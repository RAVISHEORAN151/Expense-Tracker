import 'dotenv/config';
import app from './app.js';
import { PORT } from './constants.js';

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});