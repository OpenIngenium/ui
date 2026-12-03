import { shallowMount, createLocalVue } from "@vue/test-utils";
import Vuex from "vuex";
import sinon from "sinon";
import Header from "../../../../src/modules/header/Header.vue";

const localVue = createLocalVue();
localVue.use(Vuex);

function makeJwt(payload) {
    const b64 = (obj) => window.btoa(JSON.stringify(obj)).replace(/=+$/, "");
    return `${b64({alg: "HS256", typ: "JWT"})}.${b64(payload)}.sig`;
}

describe("Header.vue menu", () => {
    let wrapper;

    function build(scopes) {
        const exp = Math.floor(Date.now() / 1000) + 3600;
        document.cookie = `access_token=${makeJwt({username: "alice", roles: [], scopes, exp})}`;
        wrapper = shallowMount(Header, {
            localVue,
            store: new Vuex.Store({
                getters: {venueGroupNameMap: () => ({})},
                actions: {getVenueGroups: sinon.spy()}
            }),
            mocks: {$router: {currentRoute: {path: "/"}}}
        });
        return wrapper;
    }

    function links() {
        return wrapper.findAll("a").wrappers.map(a => a.text().trim());
    }

    afterEach(() => {
        wrapper.destroy();
        document.cookie = "access_token=; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    });

    it("shows Search, Reports and Project Configuration to a user with basic", () => {
        build([{scope: "basic", venue_group_id: ""}]);
        expect(links()).toContain("Search");
        expect(links()).toContain("Reports");
        expect(links().some(t => t.startsWith("Project Configuration"))).toBe(true);
        expect(links()).not.toContain("Admin");
    });

    it("hides Search, Reports and Project Configuration from a user without basic", () => {
        build([{scope: "admin", venue_group_id: ""}]);
        expect(links()).not.toContain("Search");
        expect(links()).not.toContain("Reports");
        expect(links().some(t => t.startsWith("Project Configuration"))).toBe(false);
        expect(links()).toContain("Admin");
    });
});
