import express from "express";
import connectToDatabase from "../db.js";

const db = await connectToDatabase();
const router = express.Router();
const collection = "pizze";

router.get("/", async (req, res) => {
    try {
        const filter = {};

        const naziv = req.query.naziv;
        if (naziv) {
            filter.naziv = naziv;
        }

        const raspon = {};

        const cijena_min = req.query.cijena_min;
        if (cijena_min && !isNaN(cijena_min)) {
            raspon.$gte = Number(cijena_min);
        }

        const cijena_max = req.query.cijena_max;
        if (cijena_max && !isNaN(cijena_max)) {
            raspon.$lte = Number(cijena_max);
        }

        if (Object.keys(raspon).length > 0) {
            filter.$or = ["mala", "srednja", "jumbo"].map((v) => ({
                [`cijene.${v}`]: raspon,
            }));
        }

        const sortiranje = {};

        const sort = req.query.sort;
        if (sort && ["asc", "desc"].includes(sort)) {
            sort === "asc"
                ? (sortiranje["cijene.mala"] = 1)
                : (sortiranje["cijene.mala"] = -1);
        }

        let pizze = await db
            .collection(collection)
            .find(filter)
            .sort(sortiranje)
            .toArray();

        if (pizze.length === 0 || !pizze) {
            return res.status(404).json({ message: "Nema dostupnih pizza." });
        }

        res.status(200).json(pizze);
    } catch (err) {
        return res.status(500).json({ greska: err });
    }
});

router.get("/:naziv", async (req, res) => {
    try {
        const naziv = req.params.naziv;
        const pizza = await db.collection(collection).findOne({ naziv: naziv });

        if (!pizza) {
            return res.status(404).json({
                message: `Pizza s nazivom '${naziv}' nije pronađena.`,
            });
        }

        res.status(200).json(pizza);
    } catch (err) {
        return res.status(500).json({ greska: err });
    }
});

router.post("/", async (req, res) => {
    const data = req.body;

    if (!data) {
        return res
            .status(400)
            .json({ greska: "Poslano prazno tijelo zahtjeva." });
    }

    const pizzaKeys = ["naziv", "sastojci", "cijene", "slika_url"];
    if (!Object.keys(data).every((k) => pizzaKeys.includes(k))) {
        return res
            .status(400)
            .json({ greska: "Poslani neispravni ključevi za pizzu." });
    }

    const cijeneKeys = ["mala", "srednja", "jumbo"];
    if (!Object.keys(data.cijene).every((k) => cijeneKeys.includes(k))) {
        return res
            .status(400)
            .json({ greska: "Poslani neispravni ključevi veličina pizze." });
    }

    if (Object.values(data.cijene).some((v) => isNaN(v))) {
        return res
            .status(400)
            .json({ greska: "Poslana cijena koja nije broj." });
    }

    if (Object.values(data.sastojci).some((v) => typeof v !== "string")) {
        return res
            .status(400)
            .json({ greska: "Poslan neispravan tip podatka sastojka." });
    }

    try {
        const result = await db.collection(collection).insertOne(data);
        res.status(201).json({ insertedId: result.insertedId });
    } catch (error) {
        console.error(error.errorResponse);
        res.status(400).json({ error: error.errorResponse });
    }
});

export default router;
