const truncate = (value, maxLength = 1024) => {
  if (!value) {
    return "";
  }

  return value.length > maxLength
    ? `${value.slice(0, maxLength - 1)}...`
    : value;
};

const createEmbed = ({
  title,
  description,
  url,
  color = 0x5865f2,
  fields = []
}) => ({
  title,
  description,
  url,
  color,
  fields: fields.filter((field) => field && field.value)
});

const formatPushEvent = (payload) => {
  const commits = (payload.commits || []).slice(0, 5);
  const branchName = payload.ref?.replace("refs/heads/", "") || payload.ref;

  return {
    username: "GitHub",
    embeds: [
      createEmbed({
        title: `${payload.repository.full_name}: push to ${branchName}`,
        description: `${payload.pusher?.name || "Someone"} pushed ${
          payload.commits?.length || 0
        } commit(s).`,
        url: payload.compare,
        color: 0x57f287,
        fields: [
          {
            name: "Repository",
            value: payload.repository.full_name,
            inline: true
          },
          {
            name: "Branch",
            value: branchName || "unknown",
            inline: true
          },
          {
            name: "Commits",
            value:
              commits.map((commit) => `- ${truncate(commit.message, 120)}`).join("\n") ||
              "No commit details"
          }
        ]
      })
    ]
  };
};

const formatPullRequestEvent = (payload) => ({
  username: "GitHub",
  embeds: [
    createEmbed({
      title: `${payload.repository.full_name}: pull request ${payload.action}`,
      description: `#${payload.pull_request.number} ${truncate(
        payload.pull_request.title,
        240
      )}`,
      url: payload.pull_request.html_url,
      color: 0xfee75c,
      fields: [
        {
          name: "Author",
          value: payload.pull_request.user?.login || "unknown",
          inline: true
        },
        {
          name: "Branch",
          value: `${payload.pull_request.head?.ref} -> ${payload.pull_request.base?.ref}`,
          inline: true
        },
        {
          name: "State",
          value: payload.pull_request.state,
          inline: true
        }
      ]
    })
  ]
});

const formatIssueEvent = (payload) => ({
  username: "GitHub",
  embeds: [
    createEmbed({
      title: `${payload.repository.full_name}: issue ${payload.action}`,
      description: `#${payload.issue.number} ${truncate(payload.issue.title, 240)}`,
      url: payload.issue.html_url,
      color: 0xed4245,
      fields: [
        {
          name: "Author",
          value: payload.issue.user?.login || "unknown",
          inline: true
        },
        {
          name: "State",
          value: payload.issue.state,
          inline: true
        }
      ]
    })
  ]
});

const formatReleaseEvent = (payload) => ({
  username: "GitHub",
  embeds: [
    createEmbed({
      title: `${payload.repository.full_name}: release ${payload.action}`,
      description: truncate(
        payload.release.name || payload.release.tag_name || "New release",
        240
      ),
      url: payload.release.html_url,
      color: 0x3498db,
      fields: [
        {
          name: "Tag",
          value: payload.release.tag_name || "unknown",
          inline: true
        },
        {
          name: "Draft",
          value: String(Boolean(payload.release.draft)),
          inline: true
        },
        {
          name: "Pre-release",
          value: String(Boolean(payload.release.prerelease)),
          inline: true
        }
      ]
    })
  ]
});

const formatPingEvent = (payload) => ({
  username: "GitHub",
  content: `GitHub webhook is connected for \`${payload.repository.full_name}\`.`
});

const formatFallbackEvent = (eventName, payload) => ({
  username: "GitHub",
  embeds: [
    createEmbed({
      title: `${payload.repository?.full_name || "GitHub"}: ${eventName}`,
      description: `Received GitHub event \`${eventName}\`.`,
      url:
        payload.repository?.html_url ||
        payload.sender?.html_url ||
        "https://github.com",
      fields: [
        {
          name: "Action",
          value: payload.action || "n/a",
          inline: true
        },
        {
          name: "Sender",
          value: payload.sender?.login || "unknown",
          inline: true
        }
      ]
    })
  ]
});

const formatGitHubEventForDiscord = (eventName, payload) => {
  switch (eventName) {
    case "ping":
      return formatPingEvent(payload);
    case "push":
      return formatPushEvent(payload);
    case "pull_request":
      return formatPullRequestEvent(payload);
    case "issues":
      return formatIssueEvent(payload);
    case "release":
      return formatReleaseEvent(payload);
    default:
      return formatFallbackEvent(eventName, payload);
  }
};

module.exports = formatGitHubEventForDiscord;
