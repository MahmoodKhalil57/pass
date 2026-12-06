import { registry } from "saastemlycrm-design-system/contracts";
import * as backend_access from "../custom-ts-backend/access.ts";
import * as backend_endpoints_guest from "../custom-ts-backend/endpoints/guest.ts";
import * as backend_endpoints_staff from "../custom-ts-backend/endpoints/staff.ts";
import * as backend_facts from "../custom-ts-backend/facts.ts";
import * as backend_machines from "../custom-ts-backend/machines.ts";
import * as frontend_endpoints_views from "../custom-ts-frontend/endpoints/views.ts";
import * as frontend_visibility from "../custom-ts-frontend/visibility.ts";
import * as lib_branding from "./branding.ts";
import * as lib_collections from "./collections.ts";
import * as lib_ds from "./ds.ts";
import * as lib_i18n from "./i18n.ts";
import * as lib_l10n from "./l10n.ts";
import * as lib_lang from "./lang.ts";
import * as lib_links from "./links.ts";
import * as lib_looks from "./looks.ts";
import * as lib_pages from "./pages.ts";
import * as lib_seed from "./seed.ts";
import * as transformers_allergens from "../transformers/allergens.ts";
import * as transformers_catering from "../transformers/catering.ts";
import * as transformers_views_common from "../transformers/views/common.ts";
import * as transformers_views_guest from "../transformers/views/guest.ts";
import * as transformers_views_kitchen from "../transformers/views/kitchen.ts";
import * as transformers_views_planner from "../transformers/views/planner.ts";
import * as transformers_views_room from "../transformers/views/room.ts";

export const code = registry({
  "backend.access": backend_access,
  "backend.endpoints.guest": backend_endpoints_guest,
  "backend.endpoints.staff": backend_endpoints_staff,
  "backend.facts": backend_facts,
  "backend.machines": backend_machines,
  "frontend.endpoints.views": frontend_endpoints_views,
  "frontend.visibility": frontend_visibility,
  "lib.branding": lib_branding,
  "lib.collections": lib_collections,
  "lib.ds": lib_ds,
  "lib.i18n": lib_i18n,
  "lib.l10n": lib_l10n,
  "lib.lang": lib_lang,
  "lib.links": lib_links,
  "lib.looks": lib_looks,
  "lib.pages": lib_pages,
  "lib.seed": lib_seed,
  "transformers.allergens": transformers_allergens,
  "transformers.catering": transformers_catering,
  "transformers.views.common": transformers_views_common,
  "transformers.views.guest": transformers_views_guest,
  "transformers.views.kitchen": transformers_views_kitchen,
  "transformers.views.planner": transformers_views_planner,
  "transformers.views.room": transformers_views_room,
});

export type Code = typeof code;
