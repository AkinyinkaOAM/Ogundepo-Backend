import { Router } from 'express';
import { readDB, writeDB } from '../utils/db.js';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';

const router = Router();

function getNode(tree, path) {
  let node = tree;
  for (const segment of path) {
    node = node.children?.[segment];
    if (!node) return null;
  }
  return node;
}

function isValidTreeNode(node, isRoot = false) {
  if (!node || typeof node !== 'object' || Array.isArray(node) || typeof node.children !== 'object' || !node.children || Array.isArray(node.children)) {
    return false;
  }
  if (isRoot && (typeof node.name !== 'string' || !node.name.trim())) return false;

  return Object.entries(node.children).every(([name, child]) =>
    name.trim() !== '' &&
    !['__proto__', 'constructor', 'prototype'].includes(name) &&
    isValidTreeNode(child)
  );
}

router.get('/', (_req, res) => {
  const db = readDB();
  res.json({ root: db.familyTree.name, branches: Object.keys(db.familyTree.children) });
});

router.get('/tree', (_req, res) => {
  const db = readDB();
  res.json(db.familyTree);
});

router.put('/tree', authenticate, requireRole('admin', 'superadmin'), (req, res) => {
  if (!isValidTreeNode(req.body, true)) {
    return res.status(400).json({ message: 'A valid family tree is required' });
  }

  const db = readDB();
  db.familyTree = req.body;
  writeDB(db);
  res.json(db.familyTree);
});

router.get('/:branch/children', (req, res) => {
  const db = readDB();
  const branch = db.familyTree.children[req.params.branch];
  if (!branch) return res.status(404).json({ message: 'Branch not found' });
  res.json({ branch: req.params.branch, children: Object.keys(branch.children) });
});

// Add a new lineage entry under an existing node (path = ancestor names from root branch down).
router.post('/tree/lineage', authenticate, requireRole('admin', 'superadmin'), (req, res) => {
  const { path, name } = req.body || {};
  if (!Array.isArray(path) || !name || !name.trim()) {
    return res.status(400).json({ message: 'A parent path and a name are required' });
  }

  const db = readDB();
  const parent = getNode(db.familyTree, path);
  if (!parent) return res.status(404).json({ message: 'Parent lineage node not found' });

  const trimmedName = name.trim();
  if (parent.children[trimmedName]) {
    return res.status(409).json({ message: 'That name already exists under the selected parent' });
  }

  parent.children[trimmedName] = { children: {} };
  writeDB(db);
  res.status(201).json({ path: [...path, trimmedName], tree: db.familyTree });
});

router.delete('/tree/lineage', authenticate, requireRole('admin', 'superadmin'), (req, res) => {
  const { path } = req.body || {};
  if (!Array.isArray(path) || path.length === 0) {
    return res.status(400).json({ message: 'A path is required' });
  }

  const db = readDB();
  const parentPath = path.slice(0, -1);
  const name = path[path.length - 1];
  const parent = getNode(db.familyTree, parentPath);
  if (!parent || !parent.children[name]) {
    return res.status(404).json({ message: 'Lineage node not found' });
  }

  delete parent.children[name];
  writeDB(db);
  res.json({ tree: db.familyTree });
});

// Rename a lineage entry in place, keeping its children and sibling order.
router.patch('/tree/lineage', authenticate, requireRole('admin', 'superadmin'), (req, res) => {
  const { path, newName } = req.body || {};
  if (!Array.isArray(path) || path.length === 0 || !newName || !newName.trim()) {
    return res.status(400).json({ message: 'A path and a new name are required' });
  }

  const db = readDB();
  const parentPath = path.slice(0, -1);
  const oldName = path[path.length - 1];
  const parent = getNode(db.familyTree, parentPath);
  if (!parent || !parent.children[oldName]) {
    return res.status(404).json({ message: 'Lineage node not found' });
  }

  const trimmedName = newName.trim();
  if (trimmedName !== oldName && parent.children[trimmedName]) {
    return res.status(409).json({ message: 'That name already exists under the selected parent' });
  }

  parent.children = Object.fromEntries(
    Object.entries(parent.children).map(([key, value]) => [key === oldName ? trimmedName : key, value])
  );
  writeDB(db);
  res.json({ path: [...parentPath, trimmedName], tree: db.familyTree });
});

// Reorder the direct children of a lineage node (path = parent, order = full list of its child names).
router.post('/tree/reorder', authenticate, requireRole('admin', 'superadmin'), (req, res) => {
  const { path, order } = req.body || {};
  if (!Array.isArray(path) || !Array.isArray(order)) {
    return res.status(400).json({ message: 'A parent path and an order list are required' });
  }

  const db = readDB();
  const parent = getNode(db.familyTree, path);
  if (!parent) return res.status(404).json({ message: 'Parent lineage node not found' });

  const currentKeys = Object.keys(parent.children);
  const sameSet = currentKeys.length === order.length && currentKeys.every((k) => order.includes(k));
  if (!sameSet) {
    return res.status(400).json({ message: 'Order list must match the existing children exactly' });
  }

  parent.children = Object.fromEntries(order.map((key) => [key, parent.children[key]]));
  writeDB(db);
  res.json({ tree: db.familyTree });
});

export default router;
