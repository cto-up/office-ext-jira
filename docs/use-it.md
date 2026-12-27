# See what a Jira link is about

**Outcome:** a link to an issue shows its title, its state and its person, in cards, pages and chat.

**You need:** nothing if you gave a Jira key to Office before: it is used as it is.

1. Make an API token at <https://id.atlassian.com/manage-profile/security/api-tokens>.
2. In Office, open **Settings › Live links › Personal**, and add **Jira**: give the address of your Jira, the email of
   your account and the token.
   Check: Jira is listed, and the key is taken.
3. Paste a link such as `https://acme.atlassian.net/browse/PROJ-7` in a card.
   Check: it shows the title and the state.
4. Type words of an issue in the link picker, under **Jira**.
   Check: the issues are listed, 20 at most.

> Note: **Move to Done** uses the transition 31, which is Done in the workflow Jira gives by default. With another
> workflow, Jira refuses it.

> Note: the key goes to the address you gave, and nowhere else. The makers of this extension receive neither your key
> nor your issues. A Jira you host yourself is not covered.

> Note: an administrator who removes the extension or turns it off gets plain links. The keys stay.
