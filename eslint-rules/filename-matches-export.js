import path from "node:path";

/**
 * Requires a file to export a value whose name matches the file's base name
 * (the part before the first "."). Files may export additional values, so
 * e.g. FlowGraphNode.tsx may export FlowGraphLoading alongside FlowGraphNode.
 * Type-only exports are ignored.
 *
 * @type {import("eslint").Rule.RuleModule}
 */
const filenameMatchesExport = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Require a named export matching the file name",
    },
    schema: [],
    messages: {
      mismatch:
        "'{{file}}' must export a value named '{{expected}}' (exports: {{found}}).",
    },
  },
  create(context) {
    const file = path.basename(context.filename);
    const expected = file.split(".")[0];
    const exported = [];

    return {
      ExportNamedDeclaration(node) {
        if (node.exportKind === "type") {
          return;
        }
        for (const specifier of node.specifiers) {
          if (specifier.exportKind !== "type") {
            exported.push(specifier.exported.name);
          }
        }
        const declaration = node.declaration;
        if (
          declaration?.type === "FunctionDeclaration" ||
          declaration?.type === "ClassDeclaration"
        ) {
          exported.push(declaration.id.name);
        } else if (declaration?.type === "VariableDeclaration") {
          for (const declarator of declaration.declarations) {
            if (declarator.id.type === "Identifier") {
              exported.push(declarator.id.name);
            }
          }
        }
      },
      "Program:exit"(node) {
        if (!exported.includes(expected)) {
          context.report({
            node,
            loc: { line: 1, column: 0 },
            messageId: "mismatch",
            data: {
              file,
              expected,
              found: exported.length > 0 ? exported.join(", ") : "none",
            },
          });
        }
      },
    };
  },
};

export { filenameMatchesExport };
