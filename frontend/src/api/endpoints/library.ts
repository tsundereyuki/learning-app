/**
 * Library screen endpoints. These are the source and material list/delete
 * endpoints; they are re-exported so there is one implementation per route.
 */
export { deleteSource, getSources } from "./sources";
export { deleteMaterial, getMaterials } from "./materials";
