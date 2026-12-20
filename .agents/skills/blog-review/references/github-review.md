# Read and handle GitHub review threads

Set the target explicitly. The example uses a read-only query on PR 1.

```sh
owner=Miss-you
repo=miss-you.github.io
pr=1

gh pr view "$pr" -R "$owner/$repo" --json state,headRefOid,baseRefOid,reviewDecision,reviews
gh api graphql --paginate -F owner="$owner" -F repo="$repo" -F number="$pr" -f query='
query($owner: String!, $repo: String!, $number: Int!, $endCursor: String) {
  repository(owner: $owner, name: $repo) {
    pullRequest(number: $number) {
      number headRefOid
      reviewThreads(first: 100, after: $endCursor) {
        pageInfo { hasNextPage endCursor }
        nodes {
          id isResolved isOutdated path line originalLine
          comments(first: 1) {
            totalCount
            nodes { fullDatabaseId url body author { login } }
          }
        }
      }
    }
  }
}'
```

Read every page and confirm GitHub returned the requested PR without GraphQL errors. For threads with replies, use the paginated REST comments below. The root comment's REST `id` matches GraphQL `fullDatabaseId`. Compare IDs without truncating 64-bit values. Replies have `in_reply_to_id` pointing to the root. Keep unresolved outdated threads in the triage.

```sh
gh api --paginate "repos/$owner/$repo/pulls/$pr/comments?per_page=100"
```

With authorization, reply to the root comment using its numeric REST ID and resolve using the GraphQL **thread** ID. Use actual IDs and evidence in place of the placeholders. After an ambiguous error, re-read the thread before retrying.

```sh
gh api -X POST "repos/$owner/$repo/pulls/$pr/comments/<root-comment-id>/replies" \
  -f body='<fix SHA and verification, or evidence-backed rationale>'

gh api graphql -F id='<thread-id>' -f query='
mutation($id: ID!) {
  resolveReviewThread(input: {threadId: $id}) {
    thread { id isResolved }
  }
}'
```
