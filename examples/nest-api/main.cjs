require("reflect-metadata");
const { Controller, Get, Module } = require("@nestjs/common");
const { NestFactory } = require("@nestjs/core");
const { Client } = require("pg");
const Redis = require("ioredis");
const { trace } = require("@opentelemetry/api");
const db = new Client({
	host: "127.0.0.1",
	user: "postgres",
	database: "postgres",
	port: Number(process.env.BF_DB),
	password: process.env.BF_DB_PASS,
});
const cache = new Redis(Number(process.env.BF_REDIS), "127.0.0.1");
class Products {
	async list() {
		trace.getActiveSpan()?.setAttribute("http.route", "/products");
		const data = await trace
			.getTracer("bf-manual")
			.startActiveSpan(
				"lookup",
				{ attributes: { "bf.role": "cache", "bf.operation": "GET" } },
				async (span) => {
					try {
						const value = await cache.get("catalogue");
						span.setAttribute("bf.cache.outcome", value ? "hit" : "miss");
						return value;
					} finally {
						span.end();
					}
				},
			);
		if (data) return JSON.parse(data);
		const { rows } = await db.query("SELECT name FROM products");
		await cache.set("catalogue", JSON.stringify(rows));
		return rows;
	}
}
Controller("products")(Products);
Get()(
	Products.prototype,
	"list",
	Object.getOwnPropertyDescriptor(Products.prototype, "list"),
);
class Shop {}
Module({ controllers: [Products] })(Shop);
async function launch() {
	await db.connect();
	await db.query(
		"CREATE TEMP TABLE products (name text); INSERT INTO products VALUES ('Bearing')",
	);
	const app = await NestFactory.create(Shop, { logger: false });
	await app.listen(0, "127.0.0.1");
	process.send?.(await app.getUrl());
	process.once("disconnect", async () => {
		await app.close();
		await db.end();
		cache.disconnect();
	});
}
launch().catch(() => {
	console.error("Check isolated db and cache");
	process.exit(1);
});
