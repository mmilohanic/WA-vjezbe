import express from "express";
import connectToDatabase from "../db.js";

const db = await connectToDatabase();
const router = express.Router();
const collection = "narudzbe";

router.post("/", async (req, res) => {
    const { narucene_pizze, podaci_dostava } = req.body;
    if (!narucene_pizze || narucene_pizze.length === 0) {
        return res
            .status(400)
            .json({ message: "Nisu specificirane naručene pizze." });
    }

    const pizzeKeys = ["naziv", "kolicina", "velicina"];
    if (
        !narucene_pizze.every((pizza) =>
            Object.keys(pizza).every((k) => pizzeKeys.includes(k)),
        )
    ) {
        return res
            .status(400)
            .json({ greska: "Poslani neispravni ključevi za naručene pizze." });
    }

    const podaciKeys = ["ime", "adresa", "telefon"];
    if (!Object.keys(podaci_dostava).every((k) => podaciKeys.includes(k))) {
        return res
            .status(400)
            .json({ greska: "Poslani neispravni ključevi podataka dostave." });
    }

    if (String(podaci_dostava.telefon).replace(/\d/g, "").length !== 0) {
        return res
            .status(400)
            .json({ greska: "Poslan neispravan broj telefona." });
    }

    if (
        !narucene_pizze.every(
            (pizza) =>
                typeof pizza.naziv === "string" &&
                !isNaN(pizza.kolicina) &&
                Number.isInteger(Number(pizza.kolicina)) &&
                typeof pizza.velicina === "string",
        )
    ) {
        return res
            .status(400)
            .json({ greska: "Poslan neispravan tip podatka naručene pizze." });
    }

    let ukupna_cijena = 0;
    try {
        for (const narucena of narucene_pizze) {
            const pizza = await db
                .collection("pizze")
                .findOne({ naziv: narucena.naziv });

            if (!pizza) {
                return res.status(400).json({
                    message: `Pizza s nazivom '${narucena.naziv}' nije dostupna.`,
                });
            }

            const cijena = pizza.cijene[narucena.velicina.toLowerCase()];
            if (!cijena) {
                return res.status(400).json({
                    message: `Veličina '${narucena.velicina}' nije dostupna za pizzu '${narucena.naziv}'.`,
                });
            }

            ukupna_cijena += cijena * narucena.kolicina;
        }
    } catch (err) {
        return res.status(500).json({ greska: err });
    }
    ukupna_cijena = Number(ukupna_cijena.toFixed(2));

    const nova_narudzba = {
        ...podaci_dostava,
        narucene_pizze,
        ukupna_cijena,
    };

    try {
        const result = await db.collection(collection).insertOne(nova_narudzba);
        res.status(201).json({
            insertedId: result.insertedId,
            message: "Narudžba je uspješno kreirana.",
            narudzba: nova_narudzba,
        });
    } catch (error) {
        console.error(error.errorResponse);
        res.status(400).json({ error: error.errorResponse });
    }
});

export default router;
