import logging

from app.ai.agent import write_reply
from app.ai.classifier import classify
from app.ai.rules import CUSTOMER_STEPS, resolve
from app.ai.schemas import Decision

logger = logging.getLogger(__name__)


def decide(thread: str, has_attachments: bool = False) -> Decision:
    """Run the AI steps for one email thread. The models propose, this function decides."""
    classification = classify(thread)

    def escalate(reason: str, proposed_action: str | None = None) -> Decision:
        logger.info("Escalate (%s): %s", classification.section, reason)
        return Decision(
            action="escalate",
            section=classification.section,
            reply=classification.acknowledgement,
            reason=reason,
            proposed_action=proposed_action,
        )

    # Rules that need no reply from the agent.
    if has_attachments:
        return escalate("The email has attachments")
    if classification.needs_human:
        return escalate(classification.reason)
    if classification.section == "other":
        return escalate("The email is outside every section")

    answer = write_reply(thread, classification.section)

    # The agent asks for a colleague, or cannot answer from the knowledge base.
    if answer.action == "escalate":
        return escalate(answer.reasoning)
    if not answer.enough_information:
        return escalate("The knowledge base does not answer this")
    if not answer.reply.strip():
        return escalate("The agent wrote an empty reply")

    # Reported problems: Python decides the next step, not the model.
    if answer.issue:
        resolution = resolve(answer.issue)
        if resolution.step not in CUSTOMER_STEPS:
            reason = f"Next step: {resolution.step}"
            if resolution.reason:
                reason += f". {resolution.reason}"
            return escalate(reason, proposed_action=resolution.step)
        if resolution.missing:
            logger.info("Asking the customer for: %s", ", ".join(resolution.missing))

    # Last check before anything is sent to the customer.
    if answer.promises_an_action:
        return escalate("The reply promises an action")

    return Decision(
        action="reply",
        section=classification.section,
        reply=answer.reply,
        reason=answer.reasoning,
    )