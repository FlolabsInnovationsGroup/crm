import { Injectable, Logger } from '@nestjs/common';

import { randomUUID } from 'node:crypto';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { msg } from '@lingui/core/macro';
import { isNonEmptyString, isObject } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { UserInputError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { SENDING_DOMAIN_FILES } from 'src/modules/sending-domain/constants/sending-domain-files.constant';
import { type SaveSendingBrandInput } from 'src/modules/sending-domain/dtos/save-sending-brand.input';
import { type SendingBrand } from 'src/modules/sending-domain/types/sending-brand.type';
import { isFlolabsMailWorkspace } from 'src/modules/sending-domain/utils/is-flolabs-mail-workspace.util';
import { normalizeSendingDomain } from 'src/modules/sending-domain/utils/normalize-sending-domain.util';
import { parseRequestedDomains } from 'src/modules/sending-domain/utils/parse-requested-domains.util';
import { parseSendingBrandsStrict } from 'src/modules/sending-domain/utils/parse-sending-brands.util';
import { parseSendingDomainServerConfig } from 'src/modules/sending-domain/utils/parse-sending-domain-server-config.util';
import { parseSendingSenders } from 'src/modules/sending-domain/utils/parse-sending-senders.util';
import { validateSendingBrand } from 'src/modules/sending-domain/utils/validate-sending-brand.util';

// Brand settings live in brands.json beside domains.txt and senders.json, in
// the same shared folder; this service is the only writer of that file.
@Injectable()
export class SendingBrandService {
  private readonly logger = new Logger(SendingBrandService.name);

  private pendingWrite: Promise<unknown> = Promise.resolve();

  async listBrands(workspaceId: string): Promise<SendingBrand[]> {
    const directory = this.getDirectory(workspaceId);

    if (!isDefined(directory)) {
      return [];
    }

    const domains = await this.readAllDomains(directory);

    // A removed domain's brand stays in the file, ready if it is added back.
    return (await this.readBrands(directory)).filter((brand) =>
      domains.includes(brand.domain),
    );
  }

  async getBrand(
    workspaceId: string,
    domain: string,
  ): Promise<SendingBrand | null> {
    const brands = await this.listBrands(workspaceId);

    return brands.find((brand) => brand.domain === domain) ?? null;
  }

  async saveBrand(
    workspaceId: string,
    input: SaveSendingBrandInput,
  ): Promise<SendingBrand> {
    const directory = this.getDirectoryOrThrow(workspaceId);
    const [domains, senders] = await Promise.all([
      this.readAllDomains(directory),
      this.readDirectoryFile(directory, SENDING_DOMAIN_FILES.senders),
    ]);
    const settings = validateSendingBrand(input, {
      domains,
      senders: parseSendingSenders(senders ?? '[]'),
    });
    let savedBrand: SendingBrand = { ...settings, listmonkTemplateId: null };

    await this.updateBrands(directory, (brands) => {
      const existingBrand = brands.find(
        (brand) => brand.domain === settings.domain,
      );

      savedBrand = {
        ...settings,
        listmonkTemplateId: existingBrand?.listmonkTemplateId ?? null,
      };

      return [
        ...brands.filter((brand) => brand.domain !== settings.domain),
        savedBrand,
      ];
    });

    return savedBrand;
  }

  async removeBrand(workspaceId: string, domain: string): Promise<boolean> {
    const directory = this.getDirectoryOrThrow(workspaceId);
    const normalizedDomain = normalizeSendingDomain(domain) ?? domain;
    let isRemoved = false;

    await this.updateBrands(directory, (brands) => {
      const remainingBrands = brands.filter(
        (brand) => brand.domain !== normalizedDomain,
      );

      isRemoved = remainingBrands.length !== brands.length;

      return remainingBrands;
    });

    return isRemoved;
  }

  async saveListmonkTemplateId(
    workspaceId: string,
    domain: string,
    listmonkTemplateId: number,
  ): Promise<void> {
    await this.updateBrands(this.getDirectoryOrThrow(workspaceId), (brands) =>
      brands.map((brand) =>
        brand.domain === domain ? { ...brand, listmonkTemplateId } : brand,
      ),
    );
  }

  private getDirectory(workspaceId: string): string | null {
    const directory = process.env.FLOLABS_SENDING_DOMAINS_DIR;

    return isNonEmptyString(directory) && isFlolabsMailWorkspace(workspaceId)
      ? directory
      : null;
  }

  private getDirectoryOrThrow(workspaceId: string): string {
    const directory = this.getDirectory(workspaceId);

    if (!isDefined(directory)) {
      throw new UserInputError(
        'Sending domains are not set up on this server',
        {
          userFriendlyMessage: msg`Sending domains are not set up on this server.`,
        },
      );
    }

    return directory;
  }

  private async readAllDomains(directory: string): Promise<string[]> {
    const [serverConfig, requestedDomains] = await Promise.all([
      this.readDirectoryFile(directory, SENDING_DOMAIN_FILES.serverConfig),
      this.readDirectoryFile(directory, SENDING_DOMAIN_FILES.requestedDomains),
    ]);
    const fixedDomains = isDefined(serverConfig)
      ? (parseSendingDomainServerConfig(serverConfig)?.fixedDomains ?? [])
      : [];

    return [
      ...new Set([
        ...fixedDomains,
        ...parseRequestedDomains(requestedDomains ?? ''),
      ]),
    ];
  }

  // Reads fall back to no brands; updateBrands refuses to write over the same file.
  private async readBrands(directory: string): Promise<SendingBrand[]> {
    try {
      return parseSendingBrandsStrict(await this.readBrandsFile(directory));
    } catch (error) {
      this.logger.warn(
        `Ignoring unreadable ${SENDING_DOMAIN_FILES.brands}: ${String(error)}`,
      );

      return [];
    }
  }

  // Null only when the file does not exist yet.
  private async readBrandsFile(directory: string): Promise<string | null> {
    try {
      return await readFile(
        join(directory, SENDING_DOMAIN_FILES.brands),
        'utf8',
      );
    } catch (error) {
      if (isObject(error) && 'code' in error && error.code === 'ENOENT') {
        return null;
      }

      throw error;
    }
  }

  private async updateBrands(
    directory: string,
    update: (brands: SendingBrand[]) => SendingBrand[],
  ): Promise<void> {
    const write = this.pendingWrite.then(async () => {
      const content = await this.readBrandsFile(directory);
      const brands = update(parseSendingBrandsStrict(content));
      const target = join(directory, SENDING_DOMAIN_FILES.brands);
      const temporary = `${target}.${randomUUID()}.tmp`;

      try {
        await writeFile(temporary, `${JSON.stringify(brands, null, 2)}\n`);
        await rename(temporary, target);
      } catch (error) {
        await rm(temporary, { force: true });
        throw error;
      }
    });

    this.pendingWrite = write.catch(() => undefined);

    return write;
  }

  private async readDirectoryFile(
    directory: string,
    fileName: string,
  ): Promise<string | null> {
    try {
      return await readFile(join(directory, fileName), 'utf8');
    } catch {
      return null;
    }
  }
}
