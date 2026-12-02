#include <bits/stdc++.h>
#define int long long
#define endl '\n'
using namespace std;

struct Node{
    char value;
    Node* next;
};

// after 是已存在的節點。
void insertAfter(Node* after,char value){
    Node* node=new Node{value,nullptr};
    node->next=after->next;
    after->next=node;
}

void eraseAfter(Node* after){
    Node* victim=after->next;
    if (victim==nullptr) return;
    after->next=victim->next;
    delete victim;
}

void printList(const Node* head){
    for (const Node* node=head;node;node=node->next){
        cout<<node->value<<" -> ";
    }
    cout<<"nullptr"<<endl;
}

void solve(){
    Node* head=new Node{'A',new Node{'C',new Node{'F',nullptr}}};
    printList(head);
    insertAfter(head,'B');
    printList(head);
    eraseAfter(head);
    printList(head);
    while (head){
        Node* node=head;
        head=head->next;
        delete node;
    }
}

signed main(){
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    solve();
    return 0;
}
