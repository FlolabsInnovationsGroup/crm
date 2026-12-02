import { Module } from '@nestjs/common';

import { CoreCommonApiModule } from 'src/engine/api/common/core-common-api.module';
import { RecordCrudModule } from 'src/engine/core-modules/record-crud/record-crud.module';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { PermissionsModule } from 'src/engine/metadata-modules/permissions/permissions.module';
import { ViewPermissionsModule } from 'src/engine/metadata-modules/view-permissions/view-permissions.module';
import { ViewQueryParamsService } from 'src/engine/metadata-modules/view/services/view-query-params.service';
import { CampaignAudienceResolver } from 'src/modules/campaign/resolvers/campaign-audience.resolver';
import { CampaignBrandResolver } from 'src/modules/campaign/resolvers/campaign-brand.resolver';
import { CampaignResolver } from 'src/modules/campaign/resolvers/campaign.resolver';
import { CampaignAudiencePeopleService } from 'src/modules/campaign/services/campaign-audience-people.service';
import { CampaignAudienceStoreService } from 'src/modules/campaign/services/campaign-audience-store.service';
import { CampaignAudienceService } from 'src/modules/campaign/services/campaign-audience.service';
import { CampaignBrandTemplateService } from 'src/modules/campaign/services/campaign-brand-template.service';
import { CampaignService } from 'src/modules/campaign/services/campaign.service';
import { ListmonkClientService } from 'src/modules/campaign/services/listmonk-client.service';
import { ListmonkImportService } from 'src/modules/campaign/services/listmonk-import.service';
import { ListmonkOptOutService } from 'src/modules/campaign/services/listmonk-opt-out.service';
import { SendingDomainModule } from 'src/modules/sending-domain/sending-domain.module';

@Module({
  imports: [
    PermissionsModule,
    SendingDomainModule,
    CoreCommonApiModule,
    RecordCrudModule,
    ViewPermissionsModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
  ],
  providers: [
    ListmonkClientService,
    CampaignBrandTemplateService,
    CampaignService,
    CampaignResolver,
    CampaignBrandResolver,
    // ViewModule does not export it; it is stateless, so a local instance is safe.
    ViewQueryParamsService,
    ListmonkImportService,
    ListmonkOptOutService,
    CampaignAudienceStoreService,
    CampaignAudiencePeopleService,
    CampaignAudienceService,
    CampaignAudienceResolver,
  ],
})
export class CampaignModule {}
