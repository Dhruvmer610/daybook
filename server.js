require('dotenv').config();
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');

const Settings = require('./models/Settings');
const basicAuth = require('./middleware/basicAuth');
const locals = require('./middleware/locals');
const errors = require('./middleware/errors');
const migrateOldNoteTasks = require('./services/migrate');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true, limit: '100kb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(basicAuth);
app.use(locals);

app.use('/tasks', require('./routes/tasks'));
app.use('/notes', require('./routes/notes'));
app.use('/', require('./routes/pages'));

app.use(errors.notFound);
app.use(errors.errorHandler);

const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/daybook';

mongoose.connect(MONGODB_URI)
  .then(() => Settings.get())
  .then(() => migrateOldNoteTasks())
  .then(() => app.listen(PORT, () => console.log(`Daybook running at http://localhost:${PORT}`)))
  .catch(err => {
    console.error('Could not connect to MongoDB:', err.message);
    process.exit(1);
  });
