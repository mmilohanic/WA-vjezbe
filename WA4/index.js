import express from "express";
import path from "path";
import fs from "fs/promises";
import { existsSync, read } from "fs";
import { fileURLToPath } from "url";

const app = express();
const PORT = 3000;

app.use(express.json());

const direktorijPath = path.dirname(fileURLToPath(import.meta.url));
const zaposleniciPath = path.join(direktorijPath, "data", "zaposlenici.json");
const zaposlenik = {
    ime: "string",
    prezime: "string",
    godine_staza: "number",
    pozicija: "string",
};

async function readZaposleniciJSON() {
    if (!existsSync(zaposleniciPath)) return [];

    const data = await fs.readFile(zaposleniciPath, "utf8");
    return !data.length ? [] : JSON.parse(data);
}

async function writeZaposleniciJSON(data) {
    await fs.writeFile(zaposleniciPath, JSON.stringify(data), "utf8");
}

app.listen(PORT, (error) => {
    if (error) {
        console.error(
            `Greška prilikom pokretanja poslužitelja: ${error.message}`,
        );
    } else {
        console.log(`Server je pokrenut na http://localhost:${PORT}`);
    }
});

app.get("/zaposlenici", async (req, res) => {
    let zaposlenici = await readZaposleniciJSON();

    if (!zaposlenici.length)
        return res
            .status(204)
            .json({ nemaZaposlenika: "Nije pronađen niti jedan zaposlenik." });

    const pozicija = req.query.pozicija;
    if (pozicija)
        zaposlenici = zaposlenici.filter((z) => z.pozicija === pozicija);

    const godine_staza_min = req.query.godine_staza_min;
    if (godine_staza_min && !Number.isNaN(godine_staza_min))
        zaposlenici = zaposlenici.filter(
            (z) => z.godine_staza >= Number(godine_staza_min),
        );

    const godine_staza_max = req.query.godine_staza_max;
    if (godine_staza_max && !Number.isNaN(godine_staza_max))
        zaposlenici = zaposlenici.filter(
            (z) => z.godine_staza <= Number(godine_staza_max),
        );

    const sortiraj_po_godinama = req.query.sortiraj_po_godinama;
    if (
        sortiraj_po_godinama &&
        ["uzlazno", "silazno"].includes(sortiraj_po_godinama)
    )
        zaposlenici.sort((a, b) =>
            sortiraj_po_godinama === "uzlazno"
                ? a.godine_staza - b.godine_staza
                : b.godine_staza - a.godine_staza,
        );

    return res.status(200).json(zaposlenici);
});

app.get("/zaposlenici/:id", async (req, res) => {
    const id = req.params.id;

    if (Number.isNaN(id) || !Number.isInteger(Number(id)))
        return res
            .status(400)
            .json({ greska: "Uneseni ID mora biti cijeli broj." });

    const zaposlenici = await readZaposleniciJSON();
    const zaposlenik = zaposlenici.find((z) => z.id === parseInt(id));

    if (!zaposlenik)
        return res
            .status(404)
            .json({ greska: `Nije pronađen zaposlenik s ID-om ${id}` });

    return res.status(200).json(zaposlenik);
});

app.post("/zaposlenici", async (req, res) => {
    const data = req.body;

    console.log(req.body);

    if (!data) {
        return res.status(400).json({ greska: "HTTP body je prazan." });
    }

    if (Object.keys(data).length !== Object.keys(zaposlenik).length) {
        return res
            .status(400)
            .json({ greska: "Poslan neispravan broj podataka." });
    }

    if (!Object.keys(zaposlenik).every((key) => key in data)) {
        return res
            .status(400)
            .json({ greska: "Nisu poslani svi potrebni podaci." });
    }

    if (
        Object.entries(zaposlenik).some(
            ([key, value]) => typeof data[key] !== value,
        )
    ) {
        return res.status(400).json({
            greska: "Poslani podaci nepodržanog tipa.",
        });
    }

    if (!Number.isInteger(data.godine_staza)) {
        return res.status(400).json({
            greska: "Uneseni broj godina staža mora biti cijeli broj.",
        });
    }

    if (data.godine_staza < 0) {
        return res.status(400).json({
            greska: "Godine staža ne mogu biti negitivna vrijednost.",
        });
    }

    try {
        const zaposlenici = await readZaposleniciJSON();

        const id = Math.max(0, ...zaposlenici.map((n) => n.id)) + 1;
        const noviZaposlenik = { id, ...data };
        zaposlenici.push(noviZaposlenik);

        await writeZaposleniciJSON(zaposlenici);

        return res.status(201).json(noviZaposlenik);
    } catch (err) {
        return res
            .status(500)
            .json({ greska: `Greška pri čitanju/pisanju datoteke: ${err}` });
    }
});
