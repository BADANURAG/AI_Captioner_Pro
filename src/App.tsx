import { useState } from "react";
import Dashboard from "./components/Dashboard";
import EditorWorkspace from "./components/EditorWorkspace";
import { Project } from "./types";

export default function App() {
  const [activeProject, setActiveProject] = useState<Project | null>(null);

  return activeProject ? (
    <EditorWorkspace project={activeProject} onBack={() => setActiveProject(null)} />
  ) : (
    <Dashboard onOpenProject={(proj) => setActiveProject(proj)} />
  );
}