// Proposed pilot café. World X/Z in plaza metres, Y up. The room is fictional.
// Only the door, the floor of the passage and the outline of the back wing come from the game or the map.
const wall=.35
export const cafe={
  door:{x:10.5,line:-125,width:1.84,leaf:.92,leavesAt:-125.3},
  room:{x0:7.15,x1:13.35,z0:-134.35,z1:-126.4},   // inner faces, z1 is the street side
  wall,
  floor:.12,ceiling:5,
  counter:{x0:11.65,x1:12.25,z0:-134.35,z1:-129},
  shelf:{x0:13.05,x1:13.35,z0:-133.3,z1:-129},
  staffDoor:{x0:12.25,x1:13.05},                  // stays shut, end of the public area
  // Same table with two chairs as outside: 1.90 m along the chairs, 0.81 m across.
  set:{long:1.9,across:.82},
  tables:[[7.6,-128.2],[7.6,-130.3],[7.6,-132.4],[9.6,-130.3],[9.6,-132.4]],
  service:{x:11.2,z:-129.7},
}
