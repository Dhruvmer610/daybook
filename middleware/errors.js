function send(res, status, title, message) {
  res.status(status).render('error', { title, message }, (renderErr, html) => {
    if (renderErr) {
      console.error('Error page failed to render:', renderErr.message);
      return res.type('text').send(`${title}: ${message}`);
    }
    res.send(html);
  });
}

exports.notFound = (req, res) => send(res, 404, 'Not found', 'That page does not exist.');

// eslint-disable-next-line no-unused-vars
exports.errorHandler = (err, req, res, next) => {
  console.error('Request failed:', req.method, req.originalUrl, '\n', err);
  send(res, 500, 'Error', 'Something went wrong. Check the server log for the first error message.');
};
