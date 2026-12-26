# Checked-text implementation direction

Use own-data capture and bounded JSON parsing before closed Schema validation.
Keep one in-flight trusted port per operation and separate logical completion
from physical permit release. Abort signals, native deadline timers and a
monotonic trusted clock guard every boundary. Never log producer failures.
ESM and CJS leaf bundles are independent (`splitting: false`); root stays peer
free. Tests and packed consumers must exercise both formats and strict types.
