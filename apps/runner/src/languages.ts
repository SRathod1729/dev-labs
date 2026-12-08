import type { LanguageId } from '@dev-labs/shared/labs';

// How each language is built and run inside its container. Commands are fixed strings:
// learner input never becomes part of a command. The entry file reaches the script
// through the DL_ENTRY environment variable, and only after the API has checked it
// against the lab's starter files.
export type Runtime = {
  image: string;
  /** Shell commands run in /work. `compile` output counts as a compile error on failure. */
  compile?: string;
  run: string;
  /** Extra environment variables for the container. */
  env?: Record<string, string>;
};

export const runtimes: Record<LanguageId, Runtime> = {
  typescript: {
    image: 'dev-labs/typescript:1',
    run: 'tsx "$DL_ENTRY"',
  },
  javascript: {
    image: 'node:24-slim',
    // Starters use `export`, so treat .js files as ES modules.
    compile: `printf '{"type":"module"}' > package.json`,
    run: 'node "$DL_ENTRY"',
  },
  python: {
    image: 'python:3.12-slim',
    run: 'python3 -I -B "$DL_ENTRY"',
  },
  java: {
    image: 'eclipse-temurin:21-jdk',
    compile: 'javac -d out *.java',
    // The class to run is the entry file's name: Solution.java runs Solution, Main.java runs Main.
    run: 'java -XX:ActiveProcessorCount=1 -Xmx256m -Xss8m -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -cp out "$(basename "$DL_ENTRY" .java)"',
  },
  csharp: {
    image: 'mono:6.12',
    compile: 'mcs -nologo -out:app.exe *.cs',
    run: 'mono app.exe',
  },
  go: {
    // Copies the image's pre-built standard library into this run's own cache.
    image: 'dev-labs/go:1',
    compile: 'mkdir -p /work/.cache && cp -R /opt/gocache "$GOCACHE" && go build -o app .',
    run: './app',
    env: { GOCACHE: '/work/.cache/go', GOPATH: '/work/.cache/gopath', GOTOOLCHAIN: 'local', GOFLAGS: '-buildvcs=false', GO111MODULE: 'off', CGO_ENABLED: '0' },
  },
  cpp: {
    image: 'gcc:14',
    compile: 'g++ -std=c++20 -O2 -pipe -o app *.cpp',
    run: './app',
  },
};
