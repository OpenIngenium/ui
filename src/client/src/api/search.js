import transport from "./transport";
import { searchUrls } from "./search-url";

async function getAllQueryBuilder() {
    return await transport.get(searchUrls.allQueryBuilder(), {responseType: 'json'});
}

async function getQueryBuilder(queryBuilderId) {
    return await transport.get(searchUrls.queryBuilder(queryBuilderId), {responseType: 'json'});
}

async function saveQueryBuilder(params) {
    return await transport.post(searchUrls.queryBuilder(), params);
}

async function deleteQueryBuilder(queryBuilderId) {
    return await transport.delete(searchUrls.queryBuilder(queryBuilderId));
}

async function searchElasticService(params) {
    return await transport.post(searchUrls.search(), params);
}


const searchApi = {
    getAllQueryBuilder,
    getQueryBuilder,
    saveQueryBuilder,
    deleteQueryBuilder,
    searchElasticService
};

export default searchApi;
