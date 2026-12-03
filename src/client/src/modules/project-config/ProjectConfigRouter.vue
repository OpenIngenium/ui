<template>
    <router-view v-if="hasBasic"></router-view>
    <div v-else class="alert alert-warning" role="alert">
        You don't have permission to view Project Configuration.
    </div>
</template>

<script>
    import { hasBasic } from "../common/utils";

    export default {
        name: "ProjectConfigRouter",
        computed: {
            hasBasic() {
                return hasBasic();
            }
        }
    };
</script>
