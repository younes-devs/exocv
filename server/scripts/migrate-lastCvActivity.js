/**
 * Migration one-shot : mettre lastCvActivity = now
 * pour tous les users qui ont au moins un CV dans la base.
 *
 * Usage : node server/scripts/migrate-lastCvActivity.js
 */
'use strict';

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

const mongoose = require('mongoose');
const User     = require('../models/User');

// Schéma minimal ExoCVfile pour compter les CVs par user
const ExoCVfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
});
const ExoCVfile = mongoose.models.ExoCVfile || mongoose.model('ExoCVfile', ExoCVfileSchema);

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✓ MongoDB connecté');

  // Trouver tous les userIds distincts qui ont au moins un CV
  const userIdsWithCv = await ExoCVfile.distinct('userId');
  console.log(`→ ${userIdsWithCv.length} users avec au moins un CV`);

  // Mettre à jour uniquement ceux qui ont lastCvActivity null
  const result = await User.updateMany(
    {
      _id:            { $in: userIdsWithCv },
      lastCvActivity: null
    },
    { $set: { lastCvActivity: new Date() } }
  );

  console.log(`✓ Migration terminée : ${result.modifiedCount} users mis à jour`);
  await mongoose.disconnect();
}

run().catch(err => {
  console.error('✗ Erreur migration :', err.message);
  process.exit(1);
});
