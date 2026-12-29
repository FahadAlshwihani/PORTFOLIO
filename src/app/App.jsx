import React, { lazy, Suspense } from "react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, Routes, Route, useSearchParams } from "react-router-dom";
import SiteLayout from "../layout/SiteLayout";
import Homepage from "./Homepage";
import { PerformanceTierProvider } from "../hooks/usePerformanceTier";
import { projectPath } from "../sections/projects/projectNavigation";
import PageMetadata from "./PageMetadata";
import NotFound from "./NotFound";

const ProjectCasePage = lazy(() => import("../sections/projects/ProjectCasePage"));
const AvatarPreview = process.env.NODE_ENV === 'development' && lazy(() => import('../components/avatar/AvatarPreview'));
const ExpertiseLab = process.env.NODE_ENV === 'development' && lazy(() => import('../sections/skills/ExpertiseLab'));

function ProjectsEntry() {
  const [params] = useSearchParams();
  const { t } = useTranslation();
  const project = params.get('project');
  const known = t('projects.items', { returnObjects: true }).some(({ slug }) => slug === project);
  return <Navigate replace to={known ? projectPath(project) : '/#projects'} />;
}

export default function App() {
  const { i18n } = useTranslation();

  useEffect(() => {

    const dir =
      i18n.language === "ar"
        ? "rtl"
        : "ltr";

    document.documentElement.lang = i18n.language;
    document.documentElement.dir = dir;

    document.body.dir = dir;

    document.body.classList.remove("rtl", "ltr");
    document.body.classList.add(dir);

  }, [i18n.language]);

  if (AvatarPreview && window.location.pathname === '/__avatar') {
    return <Suspense fallback={null}><AvatarPreview /></Suspense>;
  }
  if (ExpertiseLab && window.location.pathname === '/__expertise') {
    return <Suspense fallback={null}><ExpertiseLab /></Suspense>;
  }

  return (
    <PerformanceTierProvider>
      <SiteLayout>
        <PageMetadata />
        <Routes>
          <Route path="/" element={<Homepage />} />
          <Route path="/projects" element={<ProjectsEntry />} />
          <Route path="/projects/:slug" element={<Suspense fallback={null}><ProjectCasePage /></Suspense>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </SiteLayout>
    </PerformanceTierProvider>
  );
}
