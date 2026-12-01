import assert from 'node:assert/strict';
import {fixedSpecimenEventRoutes,earliestSpecimenEventMonth} from '../public/soldiers/modern/specimen-event-route.js';
const fixture={"researchRules":{"R":{},"Z":{}},"itemSupply":{"T":{"exists":true,"eventGrants":[{"event":"E","scriptIds":["S","S0"],"grants":[{"mode":"every","count":2},{"mode":"everyMulti","count":3},{"mode":"randomOneOf","count":4}]}]},"RANDOM":{"exists":true,"eventGrants":[{"event":"E","scriptIds":["S"],"grants":[{"mode":"randomOneOf","count":1}]}]}},"eventResearchSources":{"R":[{"event":"E","scripts":[{"script":"S","executionOdds":100},{"script":"S0","executionOdds":0},{"script":"OTHER","executionOdds":100}]}],"Z":[{"event":"OTHER","scripts":[{"script":"S","executionOdds":100}]}]}};
assert.equal(fixedSpecimenEventRoutes(fixture,'T').length,1);
assert.equal(fixedSpecimenEventRoutes(fixture,'T')[0].quantity,5);
assert.equal(fixedSpecimenEventRoutes(fixture,'RANDOM').length,0);
assert.equal(fixedSpecimenEventRoutes(fixture,'missing').length,0);
assert.equal(earliestSpecimenEventMonth({firstMonth:2,lastMonth:3},0),2);
assert.equal(earliestSpecimenEventMonth({firstMonth:2,lastMonth:3},4),null);
assert.equal(earliestSpecimenEventMonth({mode:'weighted',monthWeights:[{month:5,weight:10},{month:0,weight:0}]},0),5);
assert.equal(earliestSpecimenEventMonth({mode:'weighted',lastMonth:4,monthWeights:[{month:5,weight:10}]},0),null);
assert.equal(earliestSpecimenEventMonth({executionOdds:0},0),null);
console.log('PASS exact fixed reward event and month candidates');

// Absent executionOdds is not an explicit zero. normalizeMilestoneWindow
// retains unknown values as null.
assert.equal(earliestSpecimenEventMonth({firstMonth:2,lastMonth:3,executionOdds:null},0),2);
assert.equal(earliestSpecimenEventMonth({firstMonth:2,lastMonth:3,executionOdds:0},0),null);
assert.equal(earliestSpecimenEventMonth({mode:'weighted',executionOdds:null,monthWeights:[{month:0,weight:1},{month:2,weight:0},{month:5,weight:3}]},3),5);
