package com.navipilot.obf;
public final class PhaseChecks {
    static int n;
    static void check(boolean ok) { if (!ok) throw new AssertionError("check " + n); n++; }
    public static void main(String[] args) {
        check(WideLinkPhasePreview.phase(2).equals("green_candidate"));
        check(WideLinkPhasePreview.phase(4).equals("red_candidate"));
        for (int s : new int[]{3,5,8,99}) check(WideLinkPhasePreview.phase(s).equals("unknown"));
        check(WideLinkPhasePreview.match(new int[]{2,4},new int[]{26,31},26,10,0)==2);
        check(WideLinkPhasePreview.match(new int[]{2,4},new int[]{26,26},26,10,0)==-1);
        check(WideLinkPhasePreview.match(new int[]{2,2},new int[]{26,26},26,10,0)==-1);
        check(WideLinkPhasePreview.match(new int[]{4},new int[]{26},26,1000,0)==-1);
        check(WideLinkPhasePreview.match(new int[]{4},new int[]{26},26,-1,0)==-1);
        check(WideLinkPhasePreview.match(new int[]{4},new int[]{26},26,10,1001)==-1);
        check(WideLinkPhasePreview.match(new int[]{4},new int[]{26},25,10,0)==-1);
        check(WideLinkPhasePreview.match(new int[]{4},new int[]{26},0,10,0)==-1);
        check(WideLinkPhasePreview.match(new int[]{4},new int[]{},26,10,0)==-1);
        System.out.println(n+" phase checks passed");
    }
}
