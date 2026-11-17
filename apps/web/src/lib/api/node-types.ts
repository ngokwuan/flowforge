import { api } from "./client";

export interface NodeTypePort {
  name: string;
  label: string;
}

export interface NodeTypeField {
  name: string;
  label: string;
  type: string;
  required?: boolean;
  default?: unknown;
}

export interface NodeType {
  type: string;
  label: string;
  group: string;
  description: string;
  inputs: NodeTypePort[];
  outputs: NodeTypePort[];
  fields: NodeTypeField[];
}

export async function listNodeTypesApi() {
  return api<NodeType[]>("/node-types");
}
