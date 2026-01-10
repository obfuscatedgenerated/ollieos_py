import type { Program } from "ollieos/types";

export default {
    name: "mpip",
    description: "Micropip package manager",
    usage_suffix: "",
    arg_descriptions: {},
    compat: "2.0.0",
    main: async (data) => {
        // extract from data to make code less verbose
        const { term } = data;

        term.writeln("Not yet implemented.");

        return 0;
    }
} as Program;
