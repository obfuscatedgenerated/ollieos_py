//import { ANSI, NEWLINE } from "ollieos/term_ctl";
import type { Program } from "ollieos/types";

import { loadPyodide } from "../pyodide_loader";

let last_stdout = "";
let current_stderr = "";

export const NEWLINE = "\r\n";
const FG = {
    reset: "\x1B[39m",
    black: "\x1B[30m",
    red: "\x1B[31m",
    green: "\x1B[32m",
    yellow: "\x1B[33m",
    blue: "\x1B[34m",
    magenta: "\x1B[35m",
    cyan: "\x1B[36m",
    white: "\x1B[37m",
    gray: "\x1B[90m"
};

const BG = {
    reset: "\x1B[49m",
    black: "\x1B[40m",
    red: "\x1B[41m",
    green: "\x1B[42m",
    yellow: "\x1B[44m",
    blue: "\x1B[44m",
    magenta: "\x1B[45m",
    cyan: "\x1B[46m",
    white: "\x1B[47m",
    gray: "\x1B[100m"
}

const STYLE = {
    reset_all: "\x1B[0m",
    bold: "\x1B[1m",
    dim: "\x1B[2m",
    no_bold_or_dim: "\x1B[22m",
    italic: "\x1B[3m",
    no_italic: "\x1B[23m",
    underline: "\x1B[4m",
    double_underline: "\x1B[21m",
    no_underline: "\x1B[24m",
    inverse: "\x1B[7m",
    no_inverse: "\x1B[27m",
    hidden: "\x1B[8m",
    no_hidden: "\x1B[28m",
    strikethrough: "\x1B[9m",
    no_strikethrough: "\x1B[29m",
    negative: "\x1B[7m",
    positive: "\x1B[27m"
}

const CURSOR = {
    // TODO: move cursor manipulation from edit to substitution functions here
    invisible: "\x1B[?25l",
    visible: "\x1B[?25h",
}

const PREFABS = {
    program_name: FG.cyan + STYLE.italic + STYLE.bold,
    error: FG.red + STYLE.bold,
    variable_name: FG.yellow + STYLE.bold,
    file_path: FG.green + STYLE.bold,
    dir_name: FG.blue + STYLE.bold,
    secret: STYLE.hidden + CURSOR.invisible,
}

const ANSI = {
    FG,
    BG,
    STYLE,
    CURSOR,
    PREFABS
}

// copied across ANSI temporarily until solution to export with the types is found
// TODO: remove this when solution is found

export default {
    name: "py",
    description: "Python interpreter powered by Pyodide",
    usage_suffix: "",
    arg_descriptions: {},
    compat: "2.0.0",
    main: async (data) => {
        // extract from data to make code less verbose
        const { kernel, args, term } = data;

        // extract from ANSI to make code less verbose
        const { PREFABS, STYLE } = ANSI;

        const file_arg = args[0];

        if (!file_arg) {
            term.writeln(`${PREFABS.error}No file specified. REPL is not supported yet.${STYLE.reset_all}`);
            return 1;
        }

        const fs = kernel.get_fs();
        const full_path = fs.join(fs.get_cwd(), file_arg);

        if (!await fs.exists(full_path)) {
            term.writeln(`${PREFABS.error}File not found.${STYLE.reset_all}`);
            return 1;
        }

        const value = await fs.read_file(full_path) as string;

        // prepare pyodide
        const py = await loadPyodide({ // load pyodide using the custom callbacks
            //stdout: (data) => {
            //    // replace \n not starting with \r with \r\n
            //    data = data.replace(/(?<!\r)\n/g, "\r\n");
            //    term.write(data);
            //    last_stdout = data;
            //},
            //stderr: (data) => {
            //    // replace \n not starting with \r with \r\n
            //    data = data.replace(/(?<!\r)\n/g, "\r\n");
            //    term.write(`${PREFABS.error}${data}${STYLE.reset_all}`);
            //},
            // TODO: make sync method of getting keypress on terminal, or make terminal provide a synchronous input prompt to allow stdin
            // TODO: add newline after each input prompt? need to check args... would be better to just implement stdin properly somehow or override input() in python as a cheap trick
            stdin: () => {
                // prompt using last stdout
                // an improvement to the default stdin prompt

                return prompt(`Last stdout:\n${last_stdout}\n\nEnter stdin:`);
            }
        });

        py.setStdout({
            isatty: true, raw: (data: number) => {
                const char = String.fromCharCode(data);
                
                if (char === "\n") {
                    term.write(NEWLINE);
                    last_stdout = "";
                    return;
                }

                term.write(char);
                last_stdout += char;
            }
        });

        py.setStderr({
            isatty: true, raw: (data: number) => {
                const char = String.fromCharCode(data);

                if (char === "\n") {
                    term.write(`${PREFABS.error}${current_stderr}${STYLE.reset_all}`);
                    current_stderr = "";
                    return;
                }

                current_stderr += char;
            }
        });

        // TODO: stdout is kinda broken, it sometimes just wont print anything once its run a couple times
        // although this could just be because the pyodide instance is shared
        // TODO: reset pyodide instance each time, but avoid calling loadPyodide each time
        // perhaps keep a source of truth for the pyodide instance and copy it each time then roll back to the source of truth when done
        // also, sometimes newlines arent breaking, esp after input()
                

        // run the python code
        py.runPython(value);

        // TODO: determine how to get exit code from python
        // TODO: disable js module
        // TODO: repl

        return 0;
    }
} as Program;
