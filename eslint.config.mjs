import { config } from "@remotion/eslint-config-flat";

export default [
	...config,
	{
		files: [
			"src/components/Dashboard.tsx",
			"src/components/canvas/VideoCanvasStage.tsx",
			"src/components/modals/VideoTrimStudioModal.tsx",
			"src/components/timeline/Timeline.tsx",
			"src/pages/EditorPage.tsx",
		],
		rules: {
			"@remotion/warn-native-media-tag": "off",
		},
	},
];
