# V78 native pose-source checkpoint

Prior package probe handoff 47403242863 / 15877687258 succeeded. No DB
probe, package probe, prior object compilation or model generation repeated.

CV78PoseSource implements a runtime CFuncBase<SSkeletonPose> input node
for the native S2 skin path. It accepts a validated 63-bone, unit-scale
hierarchy and pose updates preserving parent order; rejects invalid
positions, quaternions, topology and size. Submit before the next DG frame.
Upstream bone-name mapping is a caller responsibility; this is not a
retargeter or proof that arbitrary same-size poses match V78 bone names.

Only XPZV78S2PoseProbe.cpp was compiled and linked in a new isolated Win32
MSVC folder using retained native objects and the R138E engine archive.
The actual console executable ran with --isolated-pose-fixture, exit 0.
Independent analytic chain: 63 bones, local X offset 0.125, analytic inverse
bind translations. Actual CBind and MakeMMXAnimation evaluated five frames:
rest, root and child translation, root rotation, preserved pose after
seven rejected updates, restored rest. All 315 full matrices and 315
compact orientation matrices matched their respective expected values.
No model inputs were transferred, reconstructed or used. No actual V78
bone-name mapping, rest matrix conversion, geometry deformation, texture
loading, CreateSkin call or screen rendering was tested.

Reproduction: compile only the new probe TU with the established runtime
compile/link recipe, adding the pose-source header to the include path.
Use a new scratch folder and authorized engine DLL dependencies; invoke
F11-V78-native-pose-probe.exe --isolated-pose-fixture with bounded timeout.
The tested binary is local-only. No engine binary is published.

Next priority remains the full runtime smoke with authorized, already
present original XSV1/XSB1 inputs. Do not bypass a denied transfer. Once
available, validate actual native rest-bind matrices and model decoding,
then supply a named/order-verified real pose to CV78PoseSource and attach
it via existing CreateSkin in the intended native scene. Material and
texture mapping, rendered frame evidence and final integration remain
unverified. Do not repeat completed diagnostic probes.

Hosted CI only appends new source and receipt to the previous package
handoff; it does not execute the private engine.
