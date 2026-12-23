// The ruler is the floor under the photo. Grey ticks are always visible; the cobalt ticks fill in
// from left to right once, in plain CSS, after the loop above has drawn (see .ruler .fill).
export default function Ruler() {
  return (
    <div className="ruler" aria-hidden="true">
      <div className="ticks" />
      <div className="fill" />
    </div>
  );
}
