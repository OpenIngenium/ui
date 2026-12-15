<template>
    <ing-modal class="feedback-modal" v-if="showFeedbackModal" v-on:close="hideFeedbackModal">
        <template slot="title">
            <template v-if='feedbackType === "success"'>
                <h4 style="font-weight: bold; color: green; display: inline-block;">
                    <span class="glyphicon glyphicon-ok"></span>
                    Success!
                </h4>
            </template>
            <template v-if='feedbackType === "error"'>
                <h4 style="font-weight: bold; color: red; display: inline-block;">
                    <span class="glyphicon glyphicon-exclamation-sign"></span>
                    Ingenium Error
                </h4>
            </template>
            <template v-if='feedbackType === "warning"'>
                <h4 style="font-weight: bold; color: orange; display: inline-block;">
                    <span class="glyphicon glyphicon-exclamation-sign"></span>
                    Warning
                </h4>
            </template>
        </template>
        <template slot="body">
            <div v-if='feedbackType === "success"'>
                <p>{{ feedbackObject.message }} 
                    <a :href="`/authoring/${feedbackObject.procedureId}/${feedbackObject.version}`">
                        (Version {{feedbackObject.version}})
                    </a>
                </p>
            </div>
            <div v-if='feedbackType === "error"'>
                <p>An error has occurred. Please review the error message and if needed contact Ingenium support.</p>
                <div v-if="feedbackObject.message">
                    <b>Message: </b>
                    <p>{{ feedbackObject.message.replace(/'/g,"") }}</p>
                </div>
                <div v-if="feedbackObject.details">
                    <b>Details: </b>
                    <pre style="white-space: pre-wrap;">{{ feedbackObject.details }}</pre>
                </div>
            </div>
            <div v-if='feedbackType === "warning"'>
                <p>Please review the warning message and if needed contact Ingenium support.</p>
                <div v-if="feedbackObject.message">
                    <b>Message: </b>
                    <p>{{ feedbackObject.message.replace(/'/g,"") }}</p>
                </div>
                <div v-if="feedbackObject.details">
                    <b>Details: </b>
                    <pre style="white-space: pre-wrap;">{{ feedbackObject.details }}</pre>
                </div>
            </div>
        </template>
        <template slot="footer">
            <copy-error-button
                v-if='feedbackType === "error" || feedbackType === "warning"'
                class="pull-left"
                :text="fullErrorText">
            </copy-error-button>
            <button
                @click="hideFeedbackModal"
                type="button"
                class="btn btn-default pull-right">
                Dismiss
            </button>
        </template>
    </ing-modal>
</template>

<script>
    import IngModal from "./IngModal.vue";
    import CopyErrorButton from "./CopyErrorButton.vue";
    import { mapActions, mapGetters } from "vuex";

    export default {
        name: "FeedbackModal",
        components: {
            IngModal,
            CopyErrorButton
        },
        methods: {
            ...mapActions([
                "toggleFeedbackModal"
            ]),
            hideFeedbackModal: function() {
                this.toggleFeedbackModal(false);
            }
        },
        computed: {
            ...mapGetters([
                "feedbackObject",
                "feedbackType",
                "showFeedbackModal",
            ]),
            fullErrorText: function() {
                const obj = this.feedbackObject || {};
                const parts = [];
                if (obj.message) {
                    parts.push(`Message: ${`${obj.message}`.replace(/'/g, "")}`);
                }
                if (obj.details && (typeof obj.details !== "object" || Object.keys(obj.details).length)) {
                    let details = obj.details;
                    if (Array.isArray(details)) {
                        details = details.map((d) => typeof d === "object" ? JSON.stringify(d, null, 2) : `${d}`).join("\n");
                    } else if (typeof details === "object") {
                        details = JSON.stringify(details, null, 2);
                    }
                    parts.push(`Details:\n${details}`);
                }
                return parts.join("\n\n");
            }
        }
    };
</script>

<style lang="scss" scoped>

</style>
