class AdviceError(Exception):
    """Base class. Messages are safe to show to the user."""


class CaseNotFoundError(AdviceError):
    pass


class NotEnoughInformationError(AdviceError):
    """The proposal says nothing that advice could be based on."""


class AdviceGenerationError(AdviceError):
    """The AI service failed or returned an unusable answer."""
