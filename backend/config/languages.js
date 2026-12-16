const SUPPORTED_LANGUAGES = {
  javascript: {
    id: 'javascript',
    label: 'JavaScript (Node.js)',
    monacoLanguage: 'javascript',
    extension: 'js',
    judge0Id: 63,
    executable: true,
    starterCode: `// Welcome to CodeConnect!\nfunction greet(name) {\n  return \`Hello, \${name}! Ready to collaborate.\`;\n}\n\nconsole.log(greet("Developer"));\n`,
  },
  python: {
    id: 'python',
    label: 'Python 3',
    monacoLanguage: 'python',
    extension: 'py',
    judge0Id: 71,
    executable: true,
    starterCode: `# Welcome to CodeConnect!\ndef greet(name: str) -> str:\n    return f"Hello, {name}! Ready to collaborate."\n\nif __name__ == "__main__":\n    print(greet("Developer"))\n`,
  },
  java: {
    id: 'java',
    label: 'Java (OpenJDK)',
    monacoLanguage: 'java',
    extension: 'java',
    judge0Id: 62,
    executable: true,
    starterCode: `// Welcome to CodeConnect!\npublic class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, Developer! Ready to collaborate.");\n    }\n}\n`,
  },
  c: {
    id: 'c',
    label: 'C (GCC)',
    monacoLanguage: 'c',
    extension: 'c',
    judge0Id: 50,
    executable: true,
    starterCode: `// Welcome to CodeConnect!\n#include <stdio.h>\n\nint main() {\n    printf("Hello, Developer! Ready to collaborate.\\n");\n    return 0;\n}\n`,
  },
  cpp: {
    id: 'cpp',
    label: 'C++ (G++)',
    monacoLanguage: 'cpp',
    extension: 'cpp',
    judge0Id: 54,
    executable: true,
    starterCode: `// Welcome to CodeConnect!\n#include <iostream>\n\nint main() {\n    std::cout << "Hello, Developer! Ready to collaborate." << std::endl;\n    return 0;\n}\n`,
  },
  html: {
    id: 'html',
    label: 'HTML5',
    monacoLanguage: 'html',
    extension: 'html',
    judge0Id: null,
    executable: false,
    starterCode: `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <title>CodeConnect Preview</title>\n  <style>\n    body { font-family: system-ui, sans-serif; background: #0f172a; color: #f8fafc; padding: 2rem; }\n    h1 { color: #a78bfa; }\n  </style>\n</head>\n<body>\n  <h1>Hello from CodeConnect!</h1>\n  <p>Edit this HTML to see real-time collaboration and live preview.</p>\n</body>\n</html>\n`,
  },
  css: {
    id: 'css',
    label: 'CSS3',
    monacoLanguage: 'css',
    extension: 'css',
    judge0Id: null,
    executable: false,
    starterCode: `/* Welcome to CodeConnect CSS */\n:root {\n  --accent: #7c3aed;\n  --bg: #0f172a;\n}\n\nbody {\n  background: var(--bg);\n  color: #e2e8f0;\n  font-family: 'Inter', sans-serif;\n}\n`,
  },
};

const LANGUAGE_KEYS = Object.keys(SUPPORTED_LANGUAGES);

module.exports = {
  SUPPORTED_LANGUAGES,
  LANGUAGE_KEYS,
};
