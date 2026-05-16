// Called inside a Prisma transaction (tx), never outside one.
// Returns the next issue number for a given project.
export const nextIssueNumber = async (tx, projectId) => {
  const result = await tx.issue.aggregate({
    where: { projectId },
    _max: { issueNumber: true },
  })

  return (result._max.issueNumber ?? 0) + 1
}