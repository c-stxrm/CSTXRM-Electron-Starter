/* eslint-disable import/no-named-as-default-member */

/**
 * @file src/frontend/components/i18n/index.ts
 * @author c-stxrm
 *
 * Application internationalization configuration.
 *
 * Translation resources are organized by locale and namespace:
 *
 * locales/
 * ├── en/
 * │   └── common.json
 * └── fr/
 *     └── common.json
 *
 * Additional namespaces/locales can be added later without changing
 * the i18n architecture.
 */

import i18n from "i18next";
import { initReactI18next, useTranslation } from "react-i18next";

import enCommon from "./locales/en/common.json";
import frCommon from "./locales/fr/common.json";

const resources = {
    en: {
        common: enCommon
    },

    fr: {
        common: frCommon
    }
};

if (!i18n.isInitialized) {
    i18n
        .use(initReactI18next)
        .init({
            resources,

            lng: "fr",

            fallbackLng: "en",

            defaultNS: "common",

            ns: ["common"],

            interpolation: {
                escapeValue: false
            }
        });
}

export const useAppLanguage = () => {
    const { i18n } = useTranslation();

    const currentLang = i18n.language;

    const toggleLanguage = () => {
        const nextLang = currentLang.startsWith("fr")
            ? "en"
            : "fr";

        return i18n.changeLanguage(nextLang);
    };

    return {
        currentLang,
        toggleLanguage
    };
};

export default i18n;