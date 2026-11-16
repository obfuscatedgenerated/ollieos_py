import type { Program } from "ollieos/types";
import { ANSI } from "ollieos/lib/ansi";

import { load_pyodide } from "../pyodide_loader";

// extract from ANSI to make code less verbose
const { PREFABS, STYLE } = ANSI;

export default {
    name: "py",
    description: "Python interpreter powered by Pyodide",
    usage_suffix: "<file>",
    arg_descriptions: {
        "file": "The Python file to run."
    },
    compat: "3.0.0",
    main: async (data) => {
        // extract from data to make code less verbose
        const { kernel, args, term } = data;

        const file_arg = args[0];

        if (!file_arg) {
            term.writeln(`${PREFABS.error}No file specified. REPL is not supported yet.${STYLE.reset_all}`);
            return 1;
        }

        const fs = kernel.get_fs();
        const full_path = fs.absolute(file_arg);

        if (!await fs.exists(full_path)) {
            term.writeln(`${PREFABS.error}File not found.${STYLE.reset_all}`);
            return 1;
        }

        const value = await fs.read_file(full_path) as string;

        // each run is a fresh worker, so this is a fresh interpreter
        const py = await load_pyodide();

        // output is sent a line at a time, as each write to the terminal is a message to the kernel
        py.setStdout({ batched: (line: string) => term.writeln(line) });
        py.setStderr({ batched: (line: string) => term.writeln(`${PREFABS.error}${line}${STYLE.reset_all}`) });

        // python reads stdin synchronously, but the terminal can only answer asynchronously from a worker
        // TODO: stdin, maybe with jspi in a newer pyodide
        py.setStdin({
            stdin: () => {
                throw new Error("input() isn't supported yet.");
            }
        });

        // run the python code
        try {
            py.runPython(value);
        } catch (e) {
            const message = (e as Error).message;

            // sys.exit() ends the run with its code rather than as an error
            const system_exit = message.trimEnd().match(/SystemExit: (-?\d+)$/);
            if (system_exit) {
                return parseInt(system_exit[1], 10);
            }

            term.writeln(`${PREFABS.error}${message.replace(/\r?\n/g, "\r\n")}${STYLE.reset_all}`);
            return 1;
        }

        // TODO: disable js module
        // TODO: repl

        return 0;
    }
} satisfies Program;
