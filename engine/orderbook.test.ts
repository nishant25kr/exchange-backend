import { describe, expect, test } from "bun:test";
import { OrderBook } from "./orderbook";

describe("OrderBook", () => {
    test("matches a buyer against the lowest resting seller", () => {
        const orderbook = new OrderBook("sol");

        orderbook.addOrder(1, "ask", 12, 4);
        orderbook.addOrder(2, "ask", 10, 3);

        expect(orderbook.addOrder(3, "bids", 11, 5)).toEqual([
            {
                type: "fill",
                seller: 2,
                buyer: 3,
                price: 10,
                qty: 3
            },
            {
                type: "orderbookupdate",
                userId: 3,
                price: 11,
                qty: 2
            }
        ]);
    });

    test("stores a partially filled bid with only its remaining quantity", () => {
        const orderbook = new OrderBook("sol");

        expect(orderbook.addOrder(1, "bids", 10, 10)).toEqual([
            {
                type: "orderbookupdate",
                userId: 1,
                price: 10,
                qty: 10
            }
        ]);

        expect(orderbook.addOrder(2, "ask", 10, 4)).toEqual([
            {
                type: "fill",
                buyer: 1,
                seller: 2,
                price: 10,
                qty: 4
            }
        ]);

        expect(orderbook.addOrder(3, "ask", 10, 7)).toEqual([
            {
                type: "fill",
                buyer: 1,
                seller: 3,
                price: 10,
                qty: 6
            },
            {
                type: "orderbookupdate",
                userId: 3,
                price: 10,
                qty: 1
            }
        ]);
    });

    test("does not leave an empty or fully filled resting price level", () => {
        const orderbook = new OrderBook("sol");

        orderbook.addOrder(1, "bids", 10, 3);
        orderbook.addOrder(2, "ask", 10, 3);

        expect(orderbook.addOrder(3, "bids", 10, 1)).toEqual([
            {
                type: "orderbookupdate",
                userId: 3,
                price: 10,
                qty: 1
            }
        ]);
    });
});
