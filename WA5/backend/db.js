import { MongoClient } from "mongodb";
import { config } from "dotenv";

config();

const username = process.env.DB_USERNAME;
const password = process.env.DB_PASSWORD;
const cluster = process.env.DB_CLUSTER;

const mongoURI = `mongodb+srv://${username}:${password}@${cluster}.mongodb.net/`;

async function connectToDatabase() {
    try {
        const client = new MongoClient(mongoURI);
        await client.connect();
        console.log("Uspješno spajanje na bazu podataka");
        return client.db("pizzeria");
    } catch (err) {
        console.error("Greška prilikom spajanja na bazu podataka", err);
        throw err;
    }
}

export default connectToDatabase;
