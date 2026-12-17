import sinon from "sinon";
import adminApi from "../../../../src/api/admin";
import { authUrls } from "../../../../src/api/admin-urls";
import transport from "../../../../src/api/transport";
import adminStore from "../../../../src/modules/admin/admin-store";

describe("api key calls", () => {
    let stubs;

    beforeEach(() => {
        stubs = [];
    });

    afterEach(() => {
        stubs.forEach((s) => s.restore());
    });

    function stub(method, behavior) {
        const s = sinon.stub(transport, method);
        behavior(s);
        stubs.push(s);
        return s;
    }

    it("builds the auth server urls", () => {
        expect(authUrls.apiKeys()).toBe("/auth_server/api/v2/api_keys");
        expect(authUrls.apiKey(5)).toBe("/auth_server/api/v2/api_keys/5");
    });

    it("lists keys with the given params", async() => {
        const get = stub("get", (s) => s.resolves({data: {total: 0, results: []}}));
        const response = await adminApi.getApiKeys({limit: 10, offset: 0});
        expect(get.lastCall.args).toEqual(["/auth_server/api/v2/api_keys", {params: {limit: 10, offset: 0}}]);
        expect(response.data.total).toBe(0);
    });

    it("creates a key and returns the response data with the secret", async() => {
        const post = stub("post", (s) => s.resolves({data: {id: 1, key: "ing_mcp_x"}}));
        expect(await adminApi.createApiKey("desc")).toEqual({id: 1, key: "ing_mcp_x"});
        expect(post.lastCall.args).toEqual(["/auth_server/api/v2/api_keys", {description: "desc"}]);
    });

    it("rejects with the server message when creating fails", async() => {
        stub("post", (s) => s.rejects({response: {data: {message: "description is required"}}}));
        await expectAsync(adminApi.createApiKey("")).toBeRejectedWithError("description is required");
    });

    it("rejects with a fallback message when the server gave none", async() => {
        stub("post", (s) => s.rejects(new Error("Network Error")));
        await expectAsync(adminApi.createApiKey("d")).toBeRejectedWithError("Failed to create API key");
    });

    it("updates only the description", async() => {
        const put = stub("put", (s) => s.resolves({data: {id: 2, description: "new"}}));
        expect(await adminApi.updateApiKey(2, "new")).toEqual({id: 2, description: "new"});
        expect(put.lastCall.args).toEqual(["/auth_server/api/v2/api_keys/2", {description: "new"}]);
    });

    it("rejects with the server message when updating fails", async() => {
        stub("put", (s) => s.rejects({response: {data: {message: "API key not found. Id: 9"}}}));
        await expectAsync(adminApi.updateApiKey(9, "d")).toBeRejectedWithError("API key not found. Id: 9");
    });

    it("deletes a key", async() => {
        const del = stub("delete", (s) => s.resolves({status: 204}));
        await adminApi.deleteApiKey(3);
        expect(del.lastCall.args).toEqual(["/auth_server/api/v2/api_keys/3"]);
    });

    it("rejects with a fallback message when deleting fails", async() => {
        stub("delete", (s) => s.rejects(new Error("boom")));
        await expectAsync(adminApi.deleteApiKey(3)).toBeRejectedWithError("Failed to delete API key");
    });
});

describe("admin store api keys", () => {
    let stubs;

    beforeEach(() => {
        stubs = [];
    });

    afterEach(() => {
        stubs.forEach((s) => s.restore());
    });

    function stubApi(method, result) {
        const s = sinon.stub(adminApi, method).resolves(result);
        stubs.push(s);
        return s;
    }

    it("keeps the received keys and total", () => {
        const state = {apiKeys: [], totalApiKeys: 0};
        adminStore.mutations.receiveApiKeys(state, {results: [{id: 1}], total: 4});
        expect(adminStore.getters.apiKeys(state)).toEqual([{id: 1}]);
        expect(adminStore.getters.totalApiKeys(state)).toBe(4);
    });

    it("fetchApiKeys commits the response", async() => {
        stubApi("getApiKeys", {data: {results: [], total: 0}});
        const commit = sinon.spy();
        await adminStore.actions.fetchApiKeys({commit}, {limit: 1});
        expect(commit.calledWith("receiveApiKeys", {results: [], total: 0})).toBe(true);
    });

    it("createApiKey hands the secret to the caller and does not commit it", async() => {
        stubApi("createApiKey", {id: 1, key: "ing_mcp_x"});
        const commit = sinon.spy();
        expect(await adminStore.actions.createApiKey({commit}, "d")).toEqual({id: 1, key: "ing_mcp_x"});
        expect(commit.called).toBe(false);
    });

    it("editApiKey and deleteApiKey call the api", async() => {
        const update = stubApi("updateApiKey", {});
        const remove = stubApi("deleteApiKey");
        await adminStore.actions.editApiKey({commit: sinon.spy()}, {apiKeyId: 2, description: "n"});
        await adminStore.actions.deleteApiKey({commit: sinon.spy()}, 2);
        expect(update.calledWith(2, "n")).toBe(true);
        expect(remove.calledWith(2)).toBe(true);
    });
});
