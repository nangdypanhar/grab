from .schemas import FrameworkValidationResult


class FrameworkError(Exception):
    """Base class. Messages are safe to show to the user."""


class FrameworkNotFoundError(FrameworkError):
    pass


class FrameworkSelectionError(FrameworkError):
    """The evaluation mode and framework id do not fit together."""


class FrameworkStateError(FrameworkError):
    """The status of the framework does not allow the action."""


class FrameworkSourceError(FrameworkError):
    """The guideline or instructions contain nothing to extract from."""


class FrameworkExtractionError(FrameworkError):
    """The AI service failed or returned an unusable answer."""


class InvalidFrameworkError(FrameworkError):

    def __init__(self, validation: FrameworkValidationResult):
        super().__init__("The framework has errors that must be fixed first.")
        self.validation = validation
