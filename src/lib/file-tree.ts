import type { DocumentRecord, FolderRecord } from "@/lib/types";

export type FileTreeDocument = {
  kind: "document";
  document: DocumentRecord;
};

export type FileTreeFolder = {
  kind: "folder";
  folder: FolderRecord;
  children: FileTreeNode[];
};

export type FileTreeNode = FileTreeDocument | FileTreeFolder;

function compareByName(a: string, b: string): number {
  return a.localeCompare(b, undefined, { sensitivity: "base" });
}

function sortNodes(nodes: FileTreeNode[]): FileTreeNode[] {
  return [...nodes].sort((left, right) => {
    if (left.kind !== right.kind) {
      return left.kind === "folder" ? -1 : 1;
    }
    const leftName =
      left.kind === "folder" ? left.folder.name : left.document.title;
    const rightName =
      right.kind === "folder" ? right.folder.name : right.document.title;
    return compareByName(leftName || "Untitled", rightName || "Untitled");
  });
}

export function buildFileTree(
  folders: FolderRecord[],
  documents: DocumentRecord[],
): FileTreeNode[] {
  const folderMap = new Map<string, FileTreeFolder>();
  for (const folder of folders) {
    folderMap.set(folder.id, { kind: "folder", folder, children: [] });
  }

  const roots: FileTreeNode[] = [];

  for (const folder of folders) {
    const node = folderMap.get(folder.id);
    if (!node) continue;
    if (folder.parentId && folderMap.has(folder.parentId)) {
      folderMap.get(folder.parentId)?.children.push(node);
    } else {
      roots.push(node);
    }
  }

  for (const document of documents) {
    const docNode: FileTreeDocument = { kind: "document", document };
    if (document.folderId && folderMap.has(document.folderId)) {
      folderMap.get(document.folderId)?.children.push(docNode);
    } else {
      roots.push(docNode);
    }
  }

  function sortTree(nodes: FileTreeNode[]): FileTreeNode[] {
    return sortNodes(nodes).map((node) =>
      node.kind === "folder"
        ? { ...node, children: sortTree(node.children) }
        : node,
    );
  }

  return sortTree(roots);
}
