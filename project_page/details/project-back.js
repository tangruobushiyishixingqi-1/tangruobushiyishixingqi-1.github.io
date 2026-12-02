const parentProjectIds = {
  "project-smart-stamp": "project-01",
  "project-classic-games": "project-07"
};

document.querySelectorAll(".project-return-link").forEach(link => {
  const projectId = parentProjectIds[link.dataset.projectId];
  if (projectId) link.href = `/project#${projectId}`;
});
