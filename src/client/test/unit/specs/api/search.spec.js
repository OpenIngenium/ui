import sinon from "sinon";
import searchApi from "../../../../src/api/search";
import transport from "../../../../src/api/transport";

const sandbox = sinon.sandbox.create();

describe("api/search.js", () => {
    afterEach(() => sandbox.restore());

    it("returns the response of every call", async() => {
        sandbox.stub(transport, "get").resolves({data: [1]});
        sandbox.stub(transport, "post").resolves({data: [2]});
        sandbox.stub(transport, "delete").resolves({data: [3]});

        expect(await searchApi.getAllQueryBuilder()).toEqual({data: [1]});
        expect(await searchApi.getQueryBuilder("q1")).toEqual({data: [1]});
        expect(await searchApi.saveQueryBuilder({name: "n"})).toEqual({data: [2]});
        expect(await searchApi.searchElasticService({index: "all"})).toEqual({data: [2]});
        expect(await searchApi.deleteQueryBuilder("q1")).toEqual({data: [3]});
        expect(transport.get.firstCall.args[0]).toBe("/search_server/api/v1/querybuilders");
        expect(transport.get.secondCall.args[0]).toBe("/search_server/api/v1/querybuilders/q1");
    });

    it("passes errors on to the caller (a 403 is no longer swallowed into null)", async() => {
        const error = Object.assign(new Error("denied"), {response: {status: 403}});
        sandbox.stub(transport, "get").rejects(error);
        sandbox.stub(transport, "post").rejects(error);
        sandbox.stub(transport, "delete").rejects(error);

        for (const call of [
            () => searchApi.getAllQueryBuilder(),
            () => searchApi.getQueryBuilder("q1"),
            () => searchApi.saveQueryBuilder({}),
            () => searchApi.searchElasticService({}),
            () => searchApi.deleteQueryBuilder("q1")
        ]) {
            let caught = null;
            try {
                await call();
            } catch (e) {
                caught = e;
            }
            expect(caught).toBe(error);
        }
    });
});
