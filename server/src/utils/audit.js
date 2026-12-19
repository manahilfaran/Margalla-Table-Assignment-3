const AuditLog = require('../models/AuditLog');

// Record who did what to which dish
function logAction(user, dish, action, summary = '') {
  return AuditLog.create({
    dish: dish._id,
    dishName: dish.name,
    action,
    user: user.id,
    username: user.username,
    summary,
  });
}

// Describe which fields changed, e.g. "price 450 -> 500; note"
function describeChanges(before, after) {
  const changes = [];
  for (const field of ['name', 'price', 'cat']) {
    if (before[field] !== after[field]) changes.push(`${field} ${before[field]} -> ${after[field]}`);
  }
  for (const field of ['allergens', 'traces', 'ingredients']) {
    if ([...before[field]].sort().join(',') !== [...after[field]].sort().join(',')) changes.push(field);
  }
  if (before.note !== after.note) changes.push('note');
  return changes.join('; ') || 'no field changes';
}

module.exports = { logAction, describeChanges };
