import { registry } from "saastemlycrm-design-system/contracts";
import * as backend_access from "../custom-ts-backend/access.ts";
import * as backend_endpoints_pass from "../custom-ts-backend/endpoints/pass.ts";
import * as backend_endpoints_service from "../custom-ts-backend/endpoints/service.ts";
import * as backend_facts from "../custom-ts-backend/facts.ts";
import * as backend_machines from "../custom-ts-backend/machines.ts";
import * as frontend_endpoints_screens from "../custom-ts-frontend/endpoints/screens.ts";
import * as frontend_endpoints_staff from "../custom-ts-frontend/endpoints/staff.ts";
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
import * as transformers_proof from "../transformers/proof.ts";
import * as transformers_reader from "../transformers/reader.ts";
import * as transformers_recipe from "../transformers/recipe.ts";
import * as transformers_views_admin from "../transformers/views/admin.ts";
import * as transformers_views_guest from "../transformers/views/guest.ts";
import * as transformers_views_kitchen from "../transformers/views/kitchen.ts";
import * as transformers_views_service from "../transformers/views/service.ts";

export const code = registry({
  "backend.access": backend_access,
  "backend.endpoints.pass": backend_endpoints_pass,
  "backend.endpoints.service": backend_endpoints_service,
  "backend.facts": backend_facts,
  "backend.machines": backend_machines,
  "frontend.endpoints.screens": frontend_endpoints_screens,
  "frontend.endpoints.staff": frontend_endpoints_staff,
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
  "transformers.proof": transformers_proof,
  "transformers.reader": transformers_reader,
  "transformers.recipe": transformers_recipe,
  "transformers.views.admin": transformers_views_admin,
  "transformers.views.guest": transformers_views_guest,
  "transformers.views.kitchen": transformers_views_kitchen,
  "transformers.views.service": transformers_views_service,
});

export type Code = typeof code;
