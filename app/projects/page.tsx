import { RoomFrame } from '@/components/court/RoomFrame'
import { ProjectGallery } from '@/components/project-binder/ProjectGallery'

/** The desk, binder and project index between the shared room controls. */
export default function ProjectPage() {
  return (
    <RoomFrame current="projects" title="Project Binder" titleId="projects-title">
      <ProjectGallery />
    </RoomFrame>
  )
}
