import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { ServiceOffering } from "../../domain/services/ServiceOffering.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import { Slug } from "../../domain/shared/Slug.js";
import { serviceLimits } from "./serviceRules.js";

/** Luonnostekstit nykyisen sivuston aiheista (Nykyinen-sivusto.md, A56, A57, A62). */
const INITIAL_SERVICES: readonly { title: string; description: string }[] = [
  {
    title: "Perus taksipalvelu",
    description:
      "Taksikyydit Mikkelissä arkeen ja juhlaan. Kuljettaja tuntee kaupungin, ajaa rauhallisesti ja vie sinut perille turvallisesti.",
  },
  {
    title: "Kela-kyydit",
    description:
      "Ajamme Kelan korvaamia matkoja, esimerkiksi sairaalaan, hoitoon, tutkimuksiin ja kuntoutukseen.\n\nKela-kyyti tilataan aina Kelan tilausnumerosta 0800 415 700 (maksuton), ei tämän sivuston lomakkeella. Voit pyytää kyytiin automme numerolla 12944.",
  },
  {
    title: "Ennakkovaraukset",
    description:
      "Varaa kyyti etukäteen, kun tiedät lähtöajan. Voit soittaa tai lähettää kyytitilauksen lomakkeella. Kyyti on sovittu, kun olemme vahvistaneet sen.",
  },
  {
    title: "Pitkät matkat",
    description:
      "Ajamme Mikkelistä myös kauemmas, esimerkiksi Savonlinnaan, Kuopioon ja Helsinkiin. Kysy hinta-arvio puhelimella ennen matkaa.",
  },
  {
    title: "Yritysasiakkaat",
    description:
      "Kyydit yrityksille: työmatkat, vieraiden kuljetukset ja sopimusajot. Ota yhteyttä, niin sovitaan yrityksellesi sopiva tapa.",
  },
  {
    title: "Perhekuljetukset",
    description:
      "Koko perhe samaan kyytiin. Turvaistuin on saatavilla, kun varaat kyydin ennakkoon ja kerrot lapsen iän.",
  },
];

/** Riippuvuudet konstruktorissa. */
export interface SeedServicesDeps {
  unitOfWork: UnitOfWork;
  clock: Clock;
  settings: Settings;
}

/**
 * Use case: alkutilanteen palvelut piilotettuina, `npx prisma db seed` (007 O9). Luo ne vain, kun
 * palveluita ei ole yhtään, joten uusi ajo ei muuta SuperAdminin tekstejä.
 */
export class SeedServices {
  constructor(private readonly deps: SeedServicesDeps) {}

  async execute(): Promise<Result<{ created: number }>> {
    const { unitOfWork, clock, settings } = this.deps;
    const now = clock.now();
    return unitOfWork.run(async ({ services }) => {
      if ((await services.listInOrderForUpdate()).length > 0) return ok({ created: 0 });

      for (const [index, { title, description }] of INITIAL_SERVICES.entries()) {
        const service = ServiceOffering.create(
          {
            id: services.nextId(),
            slug: Slug.fromTitle(title).value,
            position: index + 1,
            title: { fi: title },
            description: { fi: description },
            visible: false,
            image: null,
            imageAlt: null,
          },
          serviceLimits(settings),
          now,
        );
        if (!service.ok) return service;
        const added = await services.add(service.value);
        if (!added.ok) return added;
      }
      return ok({ created: INITIAL_SERVICES.length });
    });
  }
}
