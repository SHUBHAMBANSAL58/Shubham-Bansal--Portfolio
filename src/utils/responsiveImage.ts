const GENERATED_WEBP_PREFIXES = [
  '/assets/images/project_aethergrid',
  '/assets/images/project_ecommerce_store_1793725441370',
  '/assets/images/project_hrms_system_1793725442160',
  '/assets/images/project_management_tool_1793725440680',
  '/assets/images/project_nexora_v3',
  '/assets/images/project_quizverse_nexus',
  '/assets/images/project_skillsync_ai_1793725440448',
  '/assets/images/project_tracenest',
];

export function getProjectWebpSrcSet(imagePath?: string): string | undefined {
  if (!imagePath || !imagePath.endsWith('.jpg')) return undefined;
  const base = imagePath.slice(0, -4);
  if (!GENERATED_WEBP_PREFIXES.includes(base)) return undefined;
  return `${base}-640.webp 640w, ${base}-960.webp 960w, ${base}-1280.webp 1280w`;
}
