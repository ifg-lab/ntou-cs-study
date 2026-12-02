#include <bits/stdc++.h>
#define int long long
#define endl '\n'
using namespace std;

void pushMin(vector<int>&a,int x){
    a.push_back(x);
    int i=a.size()-1;
    while (i>0){
        int p=(i-1)/2;
        if (a[p]<=a[i]) break;
        swap(a[i],a[p]);
        i=p;
    }
}

// 呼叫前，堆積必須至少有一個元素。
int popMin(vector<int>&a){
    int result=a[0];
    a[0]=a.back();
    a.pop_back();
    int i=0,n=a.size();
    while (2*i+1<n){
        int l=2*i+1,r=l+1;
        int j=(r<n && a[r]<a[l])?r:l;
        if (a[i]<=a[j]) break;
        swap(a[i],a[j]);
        i=j;
    }
    return result;
}

void printHeap(const vector<int>&a){
    for (int i=0;i<(int)a.size();i++){
        if (i) cout<<' ';
        cout<<a[i];
    }
    cout<<endl;
}

void solve(){
    vector<int>a={3,7,8,12};
    pushMin(a,2);
    printHeap(a);
    cout<<popMin(a)<<endl;
    printHeap(a);
}

signed main(){
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    solve();
    return 0;
}
