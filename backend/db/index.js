import mongoose from 'mongoose';

let connection;

export const connectDB = async () => {
    if (!connection) {
        connection = mongoose.connect(process.env.MONGODB_URI);
    }
    await connection;
};