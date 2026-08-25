import { useEffect, useState } from "react";
import Dashboard from "./components/Dashboard";
import EditorWorkspace from "./components/EditorWorkspace";
import { AppLoadingScreen } from "./components/AppLoadingScreen";
import { Project } from "./types";
import "./styles/theme.css";

export default function App() {
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [transcriptionProgress, setTranscriptionProgress] = useState(0);
  const [transition, setTransition] = useState<{ destination: "home" | "editor"; project?: Project } | null>(null);

  useEffect(() => {
    if (!transition) return;

    let secondFrame = 0;
    const firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(() => {
        if (transition.destination === "editor" && transition.project) {
          setActiveProject(transition.project);
        } else {
          setTranscriptionProgress(0);
          setActiveProject(null);
        }
        setTransition(null);
      });
    });

    return () => {
      cancelAnimationFrame(firstFrame);
      if (secondFrame) cancelAnimationFrame(secondFrame);
    };
  }, [transition]);

  if (transition) {
    return <AppLoadingScreen destination={transition.destination} progress={transcriptionProgress} />;
  }

  return activeProject ? (
    <EditorWorkspace
      project={activeProject}
      transcriptionProgress={transcriptionProgress}
      onTranscriptionProgress={setTranscriptionProgress}
      onBack={() => setTransition({ destination: "home" })}
    />
  ) : (
    <Dashboard
      onOpenProject={(proj, initialProgress = 0) => {
        setTranscriptionProgress(initialProgress);
        setTransition({ destination: "editor", project: proj });
      }}
      transcriptionProgress={transcriptionProgress}
      onTranscriptionProgress={setTranscriptionProgress}
    />
  );
}