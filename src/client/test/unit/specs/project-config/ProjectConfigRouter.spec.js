import { shallowMount, RouterLinkStub } from "@vue/test-utils";
import ProjectConfigRouter from "../../../../src/modules/project-config/ProjectConfigRouter.vue";

function makeJwt(payload) {
    const b64 = (obj) => window.btoa(JSON.stringify(obj)).replace(/=+$/, "");
    return `${b64({alg: "HS256", typ: "JWT"})}.${b64(payload)}.sig`;
}

describe("ProjectConfigRouter.vue", () => {
    let wrapper;

    function build(scopes) {
        document.cookie = `access_token=${makeJwt({username: "alice", scopes})}`;
        wrapper = shallowMount(ProjectConfigRouter, {stubs: {"router-view": true, RouterLinkStub}});
    }

    afterEach(() => {
        wrapper.destroy();
        document.cookie = "access_token=; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    });

    it("renders the routed page for a user with basic", () => {
        build([{scope: "basic", venue_group_id: ""}]);
        expect(wrapper.find("router-view-stub").exists()).toBe(true);
        expect(wrapper.find(".alert").exists()).toBe(false);
    });

    it("shows a permission message instead of the page without basic", () => {
        build([{scope: "admin", venue_group_id: ""}]);
        expect(wrapper.find("router-view-stub").exists()).toBe(false);
        expect(wrapper.find(".alert").text()).toContain("You don't have permission");
    });
});
