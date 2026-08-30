import { defineConfig } from "i18next-cli";

export default defineConfig({
    locales: ["en", "fr"],

    extract: {
        input: ["src/**/*.{ts,tsx}"],
        output:
            "src/frontend/components/i18n/locales/{{language}}/{{namespace}}.json",

        defaultNS: "common"
    }
});